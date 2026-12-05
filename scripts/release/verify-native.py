"""Check generated native settings after Expo prebuild; this is not a device test."""
from pathlib import Path
import plistlib,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[2]/'apps/mobile'
a='{http://schemas.android.com/apk/res/android}'
t='{http://schemas.android.com/tools}'
manifest=ET.parse(root/'android/app/src/main/AndroidManifest.xml').getroot()
app=manifest.find('application')
assert app is not None and app.get(a+'allowBackup')=='false'
assert app.get(a+'networkSecurityConfig')=='@xml/vivablue_network_security'
assert app.get(a+'usesCleartextTraffic')=='true' # local development only
assert any(x.get(a+'scheme')=='vivablue' for x in manifest.iter('data'))
for permission in ['android.permission.RECORD_AUDIO','android.permission.CAMERA']:
 assert any(x.get(a+'name')==permission and x.get(t+'node')=='remove' for x in manifest.findall('uses-permission')),permission
network=ET.parse(root/'android/app/src/main/res/xml/vivablue_network_security.xml').getroot()
assert network.find("debug-overrides/trust-anchors/certificates[@src='user']") is not None
assert not network.findall("base-config/trust-anchors/certificates[@src='user']")
plist=plistlib.loads((root/'ios/VivaBlueSalon/Info.plist').read_bytes())
assert plist['NSAppTransportSecurity']['NSAllowsArbitraryLoads'] is False
assert 'NSCameraUsageDescription' not in plist and 'NSMicrophoneUsageDescription' not in plist and 'NSFaceIDUsageDescription' not in plist
assert 'vivablue' in [scheme for entry in plist['CFBundleURLTypes'] for scheme in entry['CFBundleURLSchemes']]
for language in ['en','es']:
 assert 'NSPhotoLibraryUsageDescription' in (root/f'ios/VivaBlueSalon/Supporting/{language}.lproj/InfoPlist.strings').read_text()
print('PASS: generated Android/iOS callback, permission, backup and development TLS settings; bilingual iOS photo purpose strings.')
print('This checks development configuration. Signed/device runs and production manifest review remain separate gates.')
