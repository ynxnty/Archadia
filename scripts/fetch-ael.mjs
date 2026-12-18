import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync, inflateRawSync } from 'node:zlib'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const lockPath = join(repoRoot, 'ael.lock.json')
const outputRoot = join(repoRoot, 'resources', 'ael')
const releaseRepository = '0xff-ai/ael'

function readLockfile() {
  const lock = JSON.parse(readFileSync(lockPath, 'utf8'))
  if (
    typeof lock.version !== 'string' ||
    !/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(lock.version)
  ) {
    throw new Error(`Invalid AEL version in ${lockPath}`)
  }
  if (lock.assets === null || typeof lock.assets !== 'object') {
    throw new Error(`Missing AEL asset checksums in ${lockPath}`)
  }
  return lock
}

const platforms = {
  'darwin-arm64': {
    asset: 'ael-aarch64-apple-darwin.tar.gz',
    binary: 'ael',
    archive: 'tar.gz',
  },
  'darwin-x64': {
    asset: 'ael-x86_64-apple-darwin.tar.gz',
    binary: 'ael',
    archive: 'tar.gz',
  },
  'linux-x64': {
    asset: 'ael-x86_64-unknown-linux-gnu.tar.gz',
    binary: 'ael',
    archive: 'tar.gz',
  },
  'win32-x64': {
    asset: 'ael-x86_64-pc-windows-msvc.zip',
    binary: 'ael.exe',
    archive: 'zip',
  },
}

const hostPlatform = `${process.platform}-${process.arch}`

function parseTargets(argv) {
  if (argv.length === 0) {
    return Object.keys(platforms)
  }

  const selected = []
  for (const argument of argv) {
    if (argument === '--host') {
      if (!platforms[hostPlatform]) {
        throw new Error(`Unsupported host platform for AEL: ${hostPlatform}`)
      }
      selected.push(hostPlatform)
      continue
    }
    if (!platforms[argument]) {
      throw new Error(
        `Unknown AEL platform "${argument}". Expected one of: ${Object.keys(platforms).join(', ')}`,
      )
    }
    selected.push(argument)
  }

  return [...new Set(selected)]
}

function readCString(buffer, start, length) {
  const slice = buffer.subarray(start, start + length)
  const end = slice.indexOf(0)
  return slice.subarray(0, end === -1 ? slice.length : end).toString('utf8')
}

function archiveEntryMatches(entryName, expectedName) {
  const normalized = entryName.replaceAll('\\', '/').replace(/^\.\//, '')
  return normalized === expectedName || basename(normalized) === expectedName
}

function extractTarGz(assetName, archiveBuffer, expectedBinary) {
  const tar = gunzipSync(archiveBuffer)
  let offset = 0

  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512)
    if (header.every((byte) => byte === 0)) {
      break
    }

    const name = readCString(header, 0, 100)
    const prefix = readCString(header, 345, 500)
    const fullName = prefix ? `${prefix}/${name}` : name
    const sizeText = readCString(header, 124, 12).trim()
    const size = sizeText.length === 0 ? 0 : Number.parseInt(sizeText, 8)
    if (!Number.isFinite(size) || size < 0) {
      throw new Error(`Invalid tar entry size in ${assetName}`)
    }

    const type = String.fromCharCode(header[156] || 48)
    const dataStart = offset + 512
    const dataEnd = dataStart + size

    if ((type === '0' || type === '\0') && archiveEntryMatches(fullName, expectedBinary)) {
      return tar.subarray(dataStart, dataEnd)
    }

    offset = dataStart + Math.ceil(size / 512) * 512
  }

  throw new Error(`Archive ${assetName} does not contain ${expectedBinary}`)
}

function extractZip(assetName, archiveBuffer, expectedBinary) {
  let endOfCentralDirectory = -1
  const searchFrom = Math.max(0, archiveBuffer.length - 22 - 0xffff)
  for (let offset = archiveBuffer.length - 22; offset >= searchFrom; offset -= 1) {
    if (archiveBuffer.readUInt32LE(offset) === 0x06054b50) {
      endOfCentralDirectory = offset
      break
    }
  }
  if (endOfCentralDirectory === -1) {
    throw new Error(`Invalid zip archive ${assetName}: end of central directory not found`)
  }

  const entryCount = archiveBuffer.readUInt16LE(endOfCentralDirectory + 10)
  let centralOffset = archiveBuffer.readUInt32LE(endOfCentralDirectory + 16)
  if (centralOffset === 0xffffffff || entryCount === 0xffff) {
    throw new Error(`ZIP64 archives are not supported for ${assetName}`)
  }

  for (let index = 0; index < entryCount; index += 1) {
    if (archiveBuffer.readUInt32LE(centralOffset) !== 0x02014b50) {
      throw new Error(`Invalid central directory entry in ${assetName}`)
    }

    const compressionMethod = archiveBuffer.readUInt16LE(centralOffset + 10)
    const compressedSize = archiveBuffer.readUInt32LE(centralOffset + 20)
    const uncompressedSize = archiveBuffer.readUInt32LE(centralOffset + 24)
    const fileNameLength = archiveBuffer.readUInt16LE(centralOffset + 28)
    const extraLength = archiveBuffer.readUInt16LE(centralOffset + 30)
    const commentLength = archiveBuffer.readUInt16LE(centralOffset + 32)
    const localHeaderOffset = archiveBuffer.readUInt32LE(centralOffset + 42)
    const entryName = archiveBuffer
      .subarray(centralOffset + 46, centralOffset + 46 + fileNameLength)
      .toString('utf8')

    if (archiveEntryMatches(entryName, expectedBinary)) {
      if (archiveBuffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
        throw new Error(`Invalid local header for ${entryName} in ${assetName}`)
      }
      const localNameLength = archiveBuffer.readUInt16LE(localHeaderOffset + 26)
      const localExtraLength = archiveBuffer.readUInt16LE(localHeaderOffset + 28)
      const dataStart = localHeaderOffset + 30 + localNameLength + localExtraLength
      const compressed = archiveBuffer.subarray(dataStart, dataStart + compressedSize)

      let extracted
      if (compressionMethod === 0) {
        extracted = Buffer.from(compressed)
      } else if (compressionMethod === 8) {
        extracted = inflateRawSync(compressed)
      } else {
        throw new Error(
          `Unsupported compression method ${compressionMethod} for ${entryName} in ${assetName}`,
        )
      }

      if (extracted.length !== uncompressedSize) {
        throw new Error(`Extracted size mismatch for ${entryName} in ${assetName}`)
      }
      return extracted
    }

    centralOffset += 46 + fileNameLength + extraLength + commentLength
  }

  throw new Error(`Archive ${assetName} does not contain ${expectedBinary}`)
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex')
}

async function download(assetName, version) {
  const url = `https://github.com/${releaseRepository}/releases/download/v${version}/${assetName}`
  const response = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(120_000),
  })
  if (!response.ok) {
    throw new Error(`Failed to download ${url}: HTTP ${response.status}`)
  }
  return Buffer.from(await response.arrayBuffer())
}

async function fetchPlatform(platformKey, platform, lock) {
  const destination = join(outputRoot, platformKey)
  const binaryPath = join(destination, platform.binary)
  const manifestPath = join(destination, '.ael-source.json')
  const expectedSha256 = lock.assets[platform.asset]
  if (typeof expectedSha256 !== 'string' || !/^[0-9a-f]{64}$/.test(expectedSha256)) {
    throw new Error(`Missing or invalid SHA-256 checksum for ${platform.asset} in ${lockPath}`)
  }

  const source = {
    version: lock.version,
    asset: platform.asset,
    sha256: expectedSha256,
  }

  if (existsSync(binaryPath) && existsSync(manifestPath)) {
    try {
      const existing = JSON.parse(readFileSync(manifestPath, 'utf8'))
      if (
        existing.version === source.version &&
        existing.asset === source.asset &&
        existing.sha256 === source.sha256
      ) {
        console.log(`AEL ${platformKey}: cached ${binaryPath}`)
        return binaryPath
      }
    } catch {
      // Ignore a broken cache marker and fetch the verified archive again.
    }
  }

  console.log(`AEL ${platformKey}: downloading ${platform.asset} (v${lock.version})`)
  const archive = await download(platform.asset, lock.version)
  const actualSha256 = sha256(archive)
  if (actualSha256 !== expectedSha256) {
    throw new Error(
      `Checksum verification failed for ${platform.asset}:\n  expected ${expectedSha256}\n  actual   ${actualSha256}`,
    )
  }

  const binary =
    platform.archive === 'zip'
      ? extractZip(platform.asset, archive, platform.binary)
      : extractTarGz(platform.asset, archive, platform.binary)

  mkdirSync(destination, { recursive: true })
  rmSync(binaryPath, { force: true })
  writeFileSync(binaryPath, binary, { mode: 0o755 })
  if (process.platform !== 'win32') {
    chmodSync(binaryPath, 0o755)
  }
  writeFileSync(manifestPath, `${JSON.stringify(source, null, 2)}\n`, 'utf8')
  console.log(`AEL ${platformKey}: verified and extracted ${binaryPath}`)
  return binaryPath
}

function verifyHostBinary(binaryPath, version) {
  const result = spawnSync(binaryPath, ['--version'], { encoding: 'utf8' })
  if (result.error) {
    throw new Error(`Failed to execute ${binaryPath}: ${result.error.message}`)
  }
  if (result.status !== 0) {
    throw new Error(
      `Bundled AEL binary ${binaryPath} exited with ${result.status}: ${result.stderr || result.stdout}`,
    )
  }
  const output = `${result.stdout}${result.stderr}`.trim()
  if (output !== `ael ${version}`) {
    throw new Error(`Bundled AEL binary reported "${output}", expected "ael ${version}"`)
  }
  console.log(`AEL host verification: ${output}`)
}

async function main() {
  const lock = readLockfile()
  const targets = parseTargets(process.argv.slice(2))
  let hostBinaryPath
  for (const platformKey of targets) {
    const platform = platforms[platformKey]
    const binaryPath = await fetchPlatform(platformKey, platform, lock)
    if (platformKey === hostPlatform) {
      hostBinaryPath = binaryPath
    }
  }
  if (hostBinaryPath) {
    verifyHostBinary(hostBinaryPath, lock.version)
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
