# APK Download Folder

Place your Android APK file here as:
  public/downloads/GreenRootHub.apk

The "Download App" button in the mobile popup downloads from:
  /downloads/GreenRootHub.apk

The Express server already serves /public as static files via:
  app.use(express.static(path.join(__dirname, 'public')))

Make sure to add this static middleware in server.js if not already present.
