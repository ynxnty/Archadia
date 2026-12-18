<!-- archadia:unsigned-build-instructions -->
## 未署名ビルドの初回起動

このリリースのアプリはコード署名されていません。初回起動時に OS の警告が表示される場合があるため、次の手順で起動してください。

### macOS

1. `.dmg` を開き、`Archadia.app` を `Applications` フォルダへドラッグします。
2. ターミナルで次を実行し、ダウンロード時の隔離属性を削除します。

   ```sh
   xattr -cr /Applications/Archadia.app
   ```

3. `Applications` から `Archadia.app` を起動します。

`.zip` を展開した場合も、展開した `Archadia.app` のパスに対して同じ `xattr -cr` を実行してください。

### Windows

インストーラー（`.exe`）の実行時に SmartScreen の警告が表示された場合は、「詳細情報」を押してから「実行」を選択します。インストールは現在のユーザー単位で行われ、管理者権限は不要です。

### Linux

- **AppImage**: 実行権限を付与してから起動します。

  ```sh
  chmod +x Archadia-*.AppImage
  ./Archadia-*.AppImage
  ```

- **deb**: `sudo apt install ./Archadia-*.deb` でインストールしてから、アプリ一覧または `archadia` コマンドで起動します。
