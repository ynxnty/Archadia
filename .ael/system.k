import ael
import ael.impl
import ael.ref

# ---------------------------------------------------------------------------
# Components
# ---------------------------------------------------------------------------

ael.Component("renderer_fsd") {
    runtime = "electron_renderer"
    title = "Renderer FSD"
    statement = "Presents the workspace cockpit and UI flows through isolated React feature slices."
    description = "Owns the FSD layers app, pages, widgets, features, entities, and shared under src/renderer."
    satisfies = [ref.requirement("cockpit_visualization")]
    consumes = [ref.interface("renderer_main_rpc")]
    uses = [
        ael.Use(ref.component("orpc_bridge")) {
            purpose = "Calls Main and UtilityProcess operations through the shared oRPC client."
            via = [ref.interface("renderer_main_rpc")]
        }
    ]
    forbids = [
        ael.Forbid(ref.component("main_process")) { per = [ref.decision("layer_boundaries")] reason = "Renderer never imports Main modules directly." }
        ael.Forbid(ref.component("keychain_vault")) { per = [ref.decision("layer_boundaries")] reason = "Credentials stay inside the Main process." }
        ael.Forbid(ref.component("sqlite_drizzle")) { per = [ref.decision("layer_boundaries")] reason = "Renderer never accesses SQLite directly." }
        ael.Forbid(ref.component("github_sync")) { per = [ref.decision("layer_boundaries")] reason = "Renderer calls GitHub data through oRPC only." }
        ael.Forbid(ref.component("utility_process")) { per = [ref.decision("layer_boundaries")] reason = "Renderer never imports UtilityProcess modules." }
        ael.Forbid(ref.component("ael_runner")) { per = [ref.decision("layer_boundaries")] reason = "Renderer never imports the AEL runner." }
        ael.Forbid(ref.component("ael_adr_parser")) { per = [ref.decision("layer_boundaries")] reason = "Renderer never imports Worker parsers." }
        ael.Forbid(ref.component("workspace_write_api")) { per = [ref.invariant("workspace_read_only")] reason = "Workspace and GitHub are read-only inputs." }
    ]
    preserves = [
        ref.invariant("renderer_import_isolation"),
        ref.invariant("renderer_fsd_direction"),
        ref.invariant("renderer_orpc_only"),
        ref.invariant("no_local_tcp_ports"),
        ref.invariant("tokens_never_to_renderer"),
        ref.invariant("worker_process_isolation"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Component("orpc_bridge") {
    runtime = "electron_bridge"
    title = "oRPC Bridge"
    statement = "Defines shared contracts and validates every cross-process oRPC procedure boundary."
    description = "Owns src/shared-contracts, src/preload, and src/main/rpc as one boundary component."
    satisfies = [ref.requirement("cockpit_visualization")]
    implements = [ref.interface("renderer_main_rpc")]
    uses = [
        ael.Use(ref.component("main_process")) {
            purpose = "Dispatches validated Main RPC procedures and reads Main service results."
        }
        ael.Use(ref.component("keychain_vault")) {
            purpose = "Calls GitHub auth status and PAT operations from Main RPC handlers."
        }
        ael.Use(ref.component("sqlite_drizzle")) {
            purpose = "Persists appearance settings through SQLite repositories."
        }
        ael.Use(ref.component("github_sync")) {
            purpose = "Calls GitHub sync services from Main RPC handlers."
        }
    ]
    forbids = [
        ael.Forbid(ref.component("renderer_fsd")) { per = [ref.decision("layer_boundaries")] reason = "Bridge contracts never import Renderer code." }
        ael.Forbid(ref.component("utility_process")) { per = [ref.decision("layer_boundaries")] reason = "Main and preload never import Worker modules." }
        ael.Forbid(ref.component("ael_runner")) { per = [ref.decision("layer_boundaries")] reason = "Main and preload never import Worker modules." }
        ael.Forbid(ref.component("ael_adr_parser")) { per = [ref.decision("layer_boundaries")] reason = "Main and preload never import Worker modules." }
        ael.Forbid(ref.component("workspace_write_api")) { per = [ref.invariant("workspace_read_only")] reason = "Workspace and GitHub are read-only inputs." }
    ]
    preserves = [
        ref.invariant("orpc_zod_validation"),
        ref.invariant("no_local_tcp_ports"),
        ref.invariant("shared_contracts_pure"),
        ref.invariant("tokens_never_to_renderer"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Component("main_process") {
    runtime = "electron_main"
    title = "Main Process"
    statement = "Owns Electron lifecycle, window security, and read-only workspace registration for the app."
    description = "Owns src/main/app and src/main/workspace."
    satisfies = [ref.requirement("cockpit_visualization")]
    consumes = [ref.interface("worker_main_rpc")]
    uses = [
        ael.Use(ref.component("sqlite_drizzle")) {
            purpose = "Persists workspaces and reads cached state through SQLite repositories."
        }
        ael.Use(ref.component("keychain_vault")) {
            purpose = "Wires GitHub auth into Main RPC and the GitHub REST client."
        }
        ael.Use(ref.component("github_sync")) {
            purpose = "Starts and wires the GitHub sync scheduler during app startup."
        }
        ael.Use(ref.component("orpc_bridge")) {
            purpose = "Attaches validated oRPC handlers and contracts to the Main process."
        }
    ]
    forbids = [
        ael.Forbid(ref.component("renderer_fsd")) { per = [ref.decision("layer_boundaries")] reason = "Main never imports Renderer modules." }
        ael.Forbid(ref.component("utility_process")) { per = [ref.decision("layer_boundaries")] reason = "Main talks to UtilityProcess over MessagePort instead of imports." }
        ael.Forbid(ref.component("ael_runner")) { per = [ref.decision("layer_boundaries")] reason = "Main never imports Worker modules." }
        ael.Forbid(ref.component("ael_adr_parser")) { per = [ref.decision("layer_boundaries")] reason = "Main never imports Worker modules." }
        ael.Forbid(ref.component("workspace_write_api")) { per = [ref.invariant("workspace_read_only")] reason = "Workspace state is never modified." }
    ]
    preserves = [
        ref.invariant("sandboxed_renderer_window"),
        ref.invariant("heavy_work_off_main"),
        ref.invariant("no_local_tcp_ports"),
        ref.invariant("no_sync_fs_on_main"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Component("keychain_vault") {
    runtime = "electron_main"
    title = "Keychain Auth Vault"
    statement = "Resolves GitHub credentials and encrypts PATs without exposing raw tokens outside Main."
    description = "Owns src/main/security including auth, keychain, and gh-cli."
    satisfies = [ref.requirement("cockpit_visualization")]
    uses = [
        ael.Use(ref.component("sqlite_drizzle")) {
            purpose = "Stores encrypted PAT ciphertext and reads it for decryption."
        }
    ]
    forbids = [
        ael.Forbid(ref.component("main_process")) { per = [ref.decision("layer_boundaries")] reason = "Security modules do not depend on lifecycle or RPC wiring." }
        ael.Forbid(ref.component("github_sync")) { per = [ref.decision("layer_boundaries")] reason = "Credential management stays independent of GitHub sync." }
        ael.Forbid(ref.component("renderer_fsd")) { per = [ref.decision("layer_boundaries")] reason = "Security never imports Renderer modules." }
        ael.Forbid(ref.component("utility_process")) { per = [ref.decision("layer_boundaries")] reason = "Security never imports Worker modules." }
        ael.Forbid(ref.component("ael_runner")) { per = [ref.decision("layer_boundaries")] reason = "Security never imports Worker modules." }
        ael.Forbid(ref.component("ael_adr_parser")) { per = [ref.decision("layer_boundaries")] reason = "Security never imports Worker modules." }
        ael.Forbid(ref.component("workspace_write_api")) { per = [ref.invariant("workspace_read_only")] reason = "Workspace and GitHub are read-only inputs." }
    ]
    preserves = [
        ref.invariant("tokens_never_plaintext"),
        ref.invariant("tokens_never_to_renderer"),
        ref.invariant("gh_cli_token_reuse"),
        ref.invariant("read_only_github_scopes"),
        ref.invariant("keyring_memory_fallback"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Component("sqlite_drizzle") {
    runtime = "electron_main"
    title = "SQLite Drizzle"
    statement = "Persists application state in userData SQLite and applies Drizzle migrations on boot."
    description = "Owns src/main/db with schema, migrations, and repositories."
    satisfies = [ref.requirement("cockpit_visualization")]
    forbids = [
        ael.Forbid(ref.component("main_process")) { per = [ref.decision("layer_boundaries")] reason = "Persistence does not depend on lifecycle or RPC wiring." }
        ael.Forbid(ref.component("keychain_vault")) { per = [ref.decision("layer_boundaries")] reason = "Persistence does not depend on credential management." }
        ael.Forbid(ref.component("github_sync")) { per = [ref.decision("layer_boundaries")] reason = "Persistence does not depend on GitHub synchronization." }
        ael.Forbid(ref.component("renderer_fsd")) { per = [ref.decision("layer_boundaries")] reason = "Persistence never imports Renderer modules." }
        ael.Forbid(ref.component("utility_process")) { per = [ref.decision("layer_boundaries")] reason = "Persistence never imports Worker modules." }
        ael.Forbid(ref.component("ael_runner")) { per = [ref.decision("layer_boundaries")] reason = "Persistence never imports Worker modules." }
        ael.Forbid(ref.component("ael_adr_parser")) { per = [ref.decision("layer_boundaries")] reason = "Persistence never imports Worker modules." }
        ael.Forbid(ref.component("workspace_write_api")) { per = [ref.invariant("workspace_read_only")] reason = "Workspace state is never modified." }
    ]
    preserves = [
        ref.invariant("drizzle_migrate_on_boot"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Component("github_sync") {
    runtime = "electron_main"
    title = "GitHub Sync"
    statement = "Synchronizes GitHub issues and pull requests through cached read-only API clients."
    description = "Owns src/main/github including client and sync."
    satisfies = [ref.requirement("cockpit_visualization")]
    uses = [
        ael.Use(ref.component("keychain_vault")) {
            purpose = "Resolves GitHub access tokens on demand through the auth service."
        }
        ael.Use(ref.component("sqlite_drizzle")) {
            purpose = "Caches synced issues, pull requests, ETags, and sync status."
        }
    ]
    forbids = [
        ael.Forbid(ref.component("main_process")) { per = [ref.decision("layer_boundaries")] reason = "GitHub sync does not depend on lifecycle or RPC wiring." }
        ael.Forbid(ref.component("renderer_fsd")) { per = [ref.decision("layer_boundaries")] reason = "GitHub sync never imports Renderer modules." }
        ael.Forbid(ref.component("utility_process")) { per = [ref.decision("layer_boundaries")] reason = "GitHub sync never imports Worker modules." }
        ael.Forbid(ref.component("ael_runner")) { per = [ref.decision("layer_boundaries")] reason = "GitHub sync never imports Worker modules." }
        ael.Forbid(ref.component("ael_adr_parser")) { per = [ref.decision("layer_boundaries")] reason = "GitHub sync never imports Worker modules." }
        ael.Forbid(ref.component("workspace_write_api")) { per = [ref.invariant("workspace_read_only")] reason = "GitHub access is read-only." }
    ]
    preserves = [
        ref.invariant("read_only_github_scopes"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Component("utility_process") {
    runtime = "electron_utility_process"
    title = "Utility Process"
    statement = "Runs file watching, impact matching, and layout computation outside the Main thread."
    description = "Owns src/worker/runtime, watcher, impact, and layout."
    satisfies = [ref.requirement("cockpit_visualization")]
    implements = [ref.interface("worker_main_rpc")]
    uses = [
        ael.Use(ref.component("ael_runner")) {
            purpose = "Runs bundled AEL commands through the AEL runner from worker RPC."
        }
    ]
    forbids = [
        ael.Forbid(ref.component("main_process")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Main modules and returns results over MessagePort." }
        ael.Forbid(ref.component("keychain_vault")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Main security modules." }
        ael.Forbid(ref.component("sqlite_drizzle")) { per = [ref.decision("layer_boundaries")] reason = "Worker never touches SQLite directly." }
        ael.Forbid(ref.component("github_sync")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Main GitHub modules." }
        ael.Forbid(ref.component("renderer_fsd")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Renderer modules." }
        ael.Forbid(ref.component("workspace_write_api")) { per = [ref.invariant("workspace_read_only")] reason = "Workspace state is never modified." }
    ]
    preserves = [
        ref.invariant("worker_process_isolation"),
        ref.invariant("no_local_tcp_ports"),
        ref.invariant("watcher_debounce_window"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Component("ael_runner") {
    runtime = "electron_utility_process"
    title = "AEL Runner"
    statement = "Executes the bundled ael CLI and ingests its JSON output with strict timeouts."
    description = "Owns src/worker/ael-runner and is the only module allowed to launch ael."
    satisfies = [ref.requirement("cockpit_visualization")]
    forbids = [
        ael.Forbid(ref.component("main_process")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Main modules." }
        ael.Forbid(ref.component("keychain_vault")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Main security modules." }
        ael.Forbid(ref.component("sqlite_drizzle")) { per = [ref.decision("layer_boundaries")] reason = "Worker never touches SQLite directly." }
        ael.Forbid(ref.component("github_sync")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Main GitHub modules." }
        ael.Forbid(ref.component("renderer_fsd")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Renderer modules." }
        ael.Forbid(ref.component("utility_process")) { per = [ref.decision("layer_boundaries")] reason = "Functional Worker modules never import runtime or sibling modules." }
        ael.Forbid(ref.component("ael_adr_parser")) { per = [ref.decision("layer_boundaries")] reason = "Functional Worker modules stay independent of each other." }
        ael.Forbid(ref.component("workspace_write_api")) { per = [ref.invariant("workspace_read_only")] reason = "The runner never writes Workspace state." }
    ]
    preserves = [
        ref.invariant("ael_cli_runner_boundary"),
        ref.invariant("worker_process_isolation"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Component("ael_adr_parser") {
    runtime = "electron_utility_process"
    title = "AEL ADR Parser"
    statement = "Parses AEL JSON, ADR Markdown, and Mermaid diagrams deterministically without LLM calls."
    description = "Owns src/worker/parser and performs no file I/O."
    satisfies = [ref.requirement("cockpit_visualization")]
    forbids = [
        ael.Forbid(ref.component("main_process")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Main modules." }
        ael.Forbid(ref.component("keychain_vault")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Main security modules." }
        ael.Forbid(ref.component("sqlite_drizzle")) { per = [ref.decision("layer_boundaries")] reason = "Worker never touches SQLite directly." }
        ael.Forbid(ref.component("github_sync")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Main GitHub modules." }
        ael.Forbid(ref.component("renderer_fsd")) { per = [ref.decision("layer_boundaries")] reason = "Worker never imports Renderer modules." }
        ael.Forbid(ref.component("utility_process")) { per = [ref.decision("layer_boundaries")] reason = "Functional Worker modules never import runtime or sibling modules." }
        ael.Forbid(ref.component("ael_runner")) { per = [ref.decision("layer_boundaries")] reason = "Functional Worker modules stay independent of each other." }
        ael.Forbid(ref.component("workspace_write_api")) { per = [ref.invariant("workspace_read_only")] reason = "Parsing never writes Workspace state." }
    ]
    preserves = [
        ref.invariant("deterministic_static_parse"),
        ref.invariant("worker_process_isolation"),
        ref.invariant("workspace_read_only"),
    ]
}

ael.Component("workspace_write_api") {
    external = True
    runtime = "external_api"
    title = "Workspace Write API"
    statement = "Represents file, Git, and GitHub write operations that Archadia must never call."
}

impl.Bind(ref.component("workspace_write_api")) {
    packages = ["write-file-atomic"]
}

# ---------------------------------------------------------------------------
# Requirements
# ---------------------------------------------------------------------------

ael.Requirement("cockpit_visualization") {
    title = "Local architecture cockpit"
    statement = "Developers inspect workspaces, pull requests, ADRs, issues, and architecture without remote writes."
}

# ---------------------------------------------------------------------------
# Decisions
# ---------------------------------------------------------------------------

ael.Decision("layer_boundaries") {
    title = "Process and layer boundaries"
    statement = "Renderer, Main, UtilityProcess, and shared contracts depend only across declared architectural boundaries."
    rationale = "Strict boundaries keep processes replaceable, keep credentials in Main, and make PR impact deterministic."
    motivated_by = [ref.requirement("cockpit_visualization")]
    governs = [
        ref.component("renderer_fsd"),
        ref.component("orpc_bridge"),
        ref.component("main_process"),
        ref.component("keychain_vault"),
        ref.component("sqlite_drizzle"),
        ref.component("github_sync"),
        ref.component("utility_process"),
        ref.component("ael_runner"),
        ref.component("ael_adr_parser"),
    ]
    rejected_alternatives = {
        renderer_main_imports = "Direct imports bypass IPC validation and break sandbox isolation."
        worker_main_imports = "Worker importing Main modules duplicates persistence ownership and DB writers."
        directory_per_component = "Splitting components by every module directory loses meaningful architecture nodes."
    }
}

ael.Decision("read_only_principle") {
    title = "Read-only Workspace and GitHub"
    statement = "Archadia never writes to Workspace or GitHub and stores application state only in local SQLite."
    rationale = "Read-only access lets teams adopt Archadia without repository changes or dangerous GitHub tokens."
    motivated_by = [ref.requirement("cockpit_visualization")]
    governs = [
        ref.invariant("workspace_read_only"),
        ref.component("renderer_fsd"),
        ref.component("orpc_bridge"),
        ref.component("main_process"),
        ref.component("keychain_vault"),
        ref.component("sqlite_drizzle"),
        ref.component("github_sync"),
        ref.component("utility_process"),
        ref.component("ael_runner"),
        ref.component("ael_adr_parser"),
    ]
    rejected_alternatives = {
        workspace_state_directory = "Committing app state into the workspace pollutes git status and needs team agreement."
        ael_layout_annotations = "AEL treats committed specs as read-only, so layout coordinates cannot live there."
        github_write_api = "Write APIs require broader tokens and optimistic update handling for little benefit."
    }
}

ael.Decision("bundled_ael_cli") {
    title = "Bundled pinned AEL CLI"
    statement = "Archadia reads AEL Specs through a pinned bundled ael CLI isolated inside one Worker module."
    rationale = "A single runner fixes the CLI version, restricts subcommands to read-only ones, and keeps execution off Main."
    motivated_by = [ref.requirement("cockpit_visualization")]
    governs = [
        ref.component("ael_runner"),
        ref.component("ael_adr_parser"),
        ref.component("utility_process"),
        ref.invariant("ael_cli_runner_boundary"),
    ]
    rejected_alternatives = {
        path_ael_cli = "Using a PATH binary makes parsing behavior vary across developer machines."
        typescript_kcl_parser = "Reimplementing KCL evaluation and AEL schemas would drift from the real interpreter."
    }
}

# ---------------------------------------------------------------------------
# Invariants
# ---------------------------------------------------------------------------

ael.Invariant("renderer_import_isolation") {
    category = "safety"
    title = "Renderer import isolation"
    statement = "Renderer source files never import Electron, Node.js built-ins, or Main and Worker modules."
    scope = [ref.component("renderer_fsd")]
}

ael.Invariant("renderer_fsd_direction") {
    category = "consistency"
    title = "Unidirectional FSD imports"
    statement = "Renderer layers depend only downward and never import sibling slices or entities."
    scope = [ref.component("renderer_fsd")]
}

ael.Invariant("renderer_orpc_only") {
    category = "consistency"
    title = "oRPC-only process access"
    statement = "Renderer reaches Main and UtilityProcess only through the shared oRPC client."
    scope = [ref.component("renderer_fsd")]
}

ael.Invariant("orpc_zod_validation") {
    category = "safety"
    title = "Validated IPC boundaries"
    statement = "Every oRPC procedure validates inputs and outputs with shared Zod schemas."
    scope = [ref.component("orpc_bridge")]
}

ael.Invariant("no_local_tcp_ports") {
    category = "security"
    title = "No local network listeners"
    statement = "Archadia never binds local TCP or HTTP ports on the host machine."
    scope = [
        ref.component("renderer_fsd"),
        ref.component("orpc_bridge"),
        ref.component("main_process"),
        ref.component("utility_process"),
    ]
}

ael.Invariant("sandboxed_renderer_window") {
    category = "safety"
    title = "Sandboxed renderer window"
    statement = "Every BrowserWindow enables sandbox and contextIsolation with Node integration disabled."
    scope = [ref.component("main_process")]
}

ael.Invariant("heavy_work_off_main") {
    category = "consistency"
    title = "Heavy work off Main"
    statement = "Main offloads AST, Git, and filesystem scans over five milliseconds to UtilityProcess."
    scope = [ref.component("main_process"), ref.component("utility_process")]
}

ael.Invariant("workspace_read_only") {
    category = "security"
    title = "Read-only Workspace and GitHub"
    statement = "Archadia writes only to userData SQLite and never mutates Workspace or GitHub state."
    scope = [
        ref.component("renderer_fsd"),
        ref.component("orpc_bridge"),
        ref.component("main_process"),
        ref.component("keychain_vault"),
        ref.component("sqlite_drizzle"),
        ref.component("github_sync"),
        ref.component("utility_process"),
        ref.component("ael_runner"),
        ref.component("ael_adr_parser"),
    ]
}

ael.Invariant("tokens_never_plaintext") {
    category = "security"
    title = "No plaintext token storage"
    statement = "Keychain never persists plaintext tokens in SQLite or JSON configuration files."
    scope = [ref.component("keychain_vault")]
}

ael.Invariant("tokens_never_to_renderer") {
    category = "security"
    title = "Tokens stay in Main"
    statement = "Raw PAT strings never cross MessagePort or reach the Renderer process."
    scope = [
        ref.component("keychain_vault"),
        ref.component("orpc_bridge"),
        ref.component("renderer_fsd"),
    ]
}

ael.Invariant("gh_cli_token_reuse") {
    category = "security"
    title = "On-demand gh CLI tokens"
    statement = "Keychain reads gh CLI tokens on demand and never copies or stores them."
    scope = [ref.component("keychain_vault")]
}

ael.Invariant("read_only_github_scopes") {
    category = "security"
    title = "Read-only GitHub scopes"
    statement = "GitHub authentication requests only read-only metadata, contents, issues, and pull request scopes."
    scope = [ref.component("keychain_vault"), ref.component("github_sync")]
}

ael.Invariant("keyring_memory_fallback") {
    category = "consistency"
    title = "Memory fallback for PAT"
    statement = "Keychain falls back to an in-memory PAT session when the OS keyring is unavailable."
    scope = [ref.component("keychain_vault")]
}

ael.Invariant("worker_process_isolation") {
    category = "consistency"
    title = "UtilityProcess execution"
    statement = "Watcher, parser, impact, layout, and AEL execution run only inside Electron UtilityProcess."
    scope = [
        ref.component("utility_process"),
        ref.component("ael_runner"),
        ref.component("ael_adr_parser"),
        ref.component("renderer_fsd"),
    ]
}

ael.Invariant("no_sync_fs_on_main") {
    category = "safety"
    title = "No synchronous Main I/O"
    statement = "Main thread performs no synchronous filesystem calls during request handling."
    scope = [ref.component("main_process")]
}

ael.Invariant("ael_cli_runner_boundary") {
    category = "security"
    title = "Isolated AEL CLI runner"
    statement = "Only ael_runner executes the bundled ael CLI, and only read-only subcommands."
    scope = [
        ref.component("ael_runner"),
        ref.component("utility_process"),
        ref.component("ael_adr_parser"),
    ]
}

ael.Invariant("drizzle_migrate_on_boot") {
    category = "consistency"
    title = "Migrations run on boot"
    statement = "SQLite applies bundled Drizzle migrations automatically during application startup."
    scope = [ref.component("sqlite_drizzle")]
}

ael.Invariant("watcher_debounce_window") {
    category = "consistency"
    title = "Watcher debounce window"
    statement = "The watcher coalesces rapid filesystem bursts over a 150ms debounce window."
    scope = [ref.component("utility_process")]
}

ael.Invariant("deterministic_static_parse") {
    category = "consistency"
    title = "Deterministic static parsing"
    statement = "AEL JSON, ADR Markdown, and Mermaid parsing is fully deterministic with zero LLM calls."
    scope = [ref.component("ael_adr_parser")]
}

ael.Invariant("shared_contracts_pure") {
    category = "consistency"
    title = "Pure shared contracts"
    statement = "Shared contracts stay pure and never import process implementations, Electron, Node built-ins, or heavy dependencies."
    scope = [ref.component("orpc_bridge")]
}

# ---------------------------------------------------------------------------
# Implementation bindings
# ---------------------------------------------------------------------------

impl.Bind(ref.component("renderer_fsd")) {
    owns = [impl.glob("src/renderer/**")]
}

impl.Bind(ref.component("orpc_bridge")) {
    owns = [
        impl.glob("src/shared-contracts/**"),
        impl.glob("src/preload/**"),
        impl.glob("src/main/rpc/**"),
    ]
}

impl.Bind(ref.component("main_process")) {
    owns = [impl.glob("src/main/app/**"), impl.glob("src/main/workspace/**")]
    code = [impl.symbol("createWindowConfig", purpose = "Creates the sandboxed BrowserWindow configuration.")]
}

impl.Bind(ref.component("keychain_vault")) {
    owns = [impl.glob("src/main/security/**")]
}

impl.Bind(ref.component("sqlite_drizzle")) {
    owns = [impl.glob("src/main/db/**")]
}

impl.Bind(ref.component("github_sync")) {
    owns = [impl.glob("src/main/github/**")]
}

impl.Bind(ref.component("utility_process")) {
    owns = [
        impl.glob("src/worker/runtime/**"),
        impl.glob("src/worker/watcher/**"),
        impl.glob("src/worker/impact/**"),
        impl.glob("src/worker/layout/**"),
    ]
}

impl.Bind(ref.component("ael_runner")) {
    owns = [impl.glob("src/worker/ael-runner/**")]
}

impl.Bind(ref.component("ael_adr_parser")) {
    owns = [impl.glob("src/worker/parser/**")]
}

# Verification bindings and documented gaps.

impl.Bind(ref.invariant("sandboxed_renderer_window")) {
    verified_by = [impl.file("src/main/app/window-config.test.ts", purpose = "Asserts sandbox, contextIsolation, and disabled Node integration values in createWindowConfig.")]
}

impl.Bind(ref.invariant("renderer_import_isolation")) {
    verified_by = [
        impl.file("scripts/check-ael-violations.mjs", purpose = "Runs the renderer import regression fixtures in CI.")
        impl.file("test/ael-violations/renderer-imports-main/expected.json", purpose = "Asserts a Renderer import of Main fails ael check with arch/forbidden-dep.")
        impl.file("test/ael-violations/renderer-imports-worker/expected.json", purpose = "Asserts a Renderer import of Worker fails ael check with arch/forbidden-dep.")
    ]
    unverified = [impl.Gap { reason = "No test asserts that Renderer source never imports Electron or Node.js built-ins." }]
}

impl.Bind(ref.invariant("renderer_fsd_direction")) {
    verified_by = [
        impl.file("scripts/check-ael-violations.mjs", purpose = "Runs the FSD violation regression fixture through Steiger in CI.")
        impl.file("test/ael-violations/fsd-entities-imports-features/expected.json", purpose = "Asserts Steiger fails with fsd/forbidden-imports when entities imports features.")
    ]
}

impl.Bind(ref.invariant("renderer_orpc_only")) {
    unverified = [impl.Gap { reason = "No test asserts that Renderer modules reach Main or UtilityProcess only through src/renderer/shared/api; AEL only forbids direct Main and Worker imports." }]
}

impl.Bind(ref.invariant("orpc_zod_validation")) {
    verified_by = [impl.file("src/main/rpc/rpc.test.ts", purpose = "Asserts invalid oRPC input returns BAD_REQUEST and invalid output returns Output validation failed.")]
}

impl.Bind(ref.invariant("no_local_tcp_ports")) {
    unverified = [impl.Gap { reason = "rpc.test.ts spies on net.Server.listen for one MessagePort RPC call, but no process-level test inspects listening sockets for Main, UtilityProcess, and Renderer." }]
}

impl.Bind(ref.invariant("heavy_work_off_main")) {
    unverified = [impl.Gap { reason = "No test measures Main-thread latency or asserts offloading; workspace Git reads currently execute asynchronously in Main." }]
}

impl.Bind(ref.invariant("workspace_read_only")) {
    verified_by = [
        impl.file("src/main/workspace/read-only-git.test.ts", purpose = "Asserts write-capable Git commands are rejected and read-only commands leave the working tree unchanged.")
        impl.file("e2e/workspace-registration.spec.ts", purpose = "Registers and unregisters a fixture workspace and asserts its Git snapshot is unchanged before and after.")
        impl.file("scripts/check-ael-violations.mjs", purpose = "Runs the workspace-write-api-import fixture asserting AEL rejects workspace write package imports.")
        impl.file("test/ael-violations/workspace-write-api-import/expected.json", purpose = "Asserts arch/forbidden-dep is reported for write-file-atomic imports.")
    ]
    unverified = [impl.Gap { reason = "No test asserts that GitHub REST and update-check clients only issue GET requests or that failed syncs leave GitHub untouched." }]
}

impl.Bind(ref.invariant("tokens_never_plaintext")) {
    verified_by = [impl.file("src/main/security/keychain/pat-store.test.ts", purpose = "Asserts PAT ciphertext is stored and SQLite database files never contain plaintext tokens.")]
}

impl.Bind(ref.invariant("tokens_never_to_renderer")) {
    verified_by = [impl.file("src/main/rpc/auth-rpc.test.ts", purpose = "Asserts auth RPC responses never include tokens and output validation rejects token fields.")]
}

impl.Bind(ref.invariant("gh_cli_token_reuse")) {
    verified_by = [impl.file("src/main/security/gh-cli/token.test.ts", purpose = "Asserts gh CLI tokens are fetched on demand with the github.com hostname flag and never persisted.")]
}

impl.Bind(ref.invariant("read_only_github_scopes")) {
    unverified = [impl.Gap { reason = "GitHub auth and sync are implemented, but no code verifies requested or granted token scopes; the UI only recommends fine-grained read-only PAT permissions." }]
}

impl.Bind(ref.invariant("keyring_memory_fallback")) {
    verified_by = [
        impl.file("src/main/security/auth/service.test.ts", purpose = "Asserts the PAT stays in memory when the keyring is unavailable, is never persisted, and is lost across sessions.")
        impl.file("src/main/security/keychain/pat-store.test.ts", purpose = "Asserts PatStore stores the PAT only in memory when safeStorage is unavailable.")
    ]
}

impl.Bind(ref.invariant("worker_process_isolation")) {
    unverified = [impl.Gap { reason = "No test asserts that watcher, parser, impact, layout, and AEL execution run only inside Electron UtilityProcess; worker tests exercise the RPC router in-process." }]
}

impl.Bind(ref.invariant("no_sync_fs_on_main")) {
    unverified = [impl.Gap { reason = "No test enforces that Main request handlers avoid synchronous filesystem calls; current Main code uses async fs/promises and execFile." }]
}

impl.Bind(ref.invariant("ael_cli_runner_boundary")) {
    verified_by = [impl.file("src/worker/ael-runner/runner.test.ts", purpose = "Asserts only read-only ael subcommands are allowed, commands add --no-daemon, and timeouts kill the process.")]
    unverified = [impl.Gap { reason = "No test asserts that modules outside src/worker/ael-runner never spawn the bundled ael binary." }]
}

impl.Bind(ref.invariant("drizzle_migrate_on_boot")) {
    verified_by = [impl.file("src/main/db/database.test.ts", purpose = "Asserts fresh and reopened databases have bundled Drizzle migrations applied without re-applying them.")]
}

impl.Bind(ref.invariant("watcher_debounce_window")) {
    verified_by = [impl.file("src/worker/watcher/watcher.test.ts", purpose = "Asserts the debouncer coalesces bursts within the 150ms window and watchWorkspace delays events until the window elapses.")]
}

impl.Bind(ref.invariant("deterministic_static_parse")) {
    unverified = [impl.Gap { reason = "ADR Markdown and Mermaid parser modules are not implemented, and no test asserts deterministic parsing with zero LLM calls." }]
}

impl.Bind(ref.invariant("shared_contracts_pure")) {
    unverified = [impl.Gap { reason = "No test inspects src/shared-contracts imports to assert absence of Electron, Node built-ins, and heavy dependencies." }]
}
