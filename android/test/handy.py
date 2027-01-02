# Probiert die App auf einem nachgebauten Android-Handy aus: öffnen, Benachrichtigungen einschalten, nachsehen ob eine ankommt
import re, subprocess, time, os
P = 'de.vtcfunktransporte.app'; os.makedirs('/tmp/bilder', exist_ok=True)
def adb(*a): return subprocess.run(['adb', *a], capture_output=True, timeout=90).stdout
def sh(c): r = adb('shell', c).decode(errors='replace'); print('$', c, '\n', r[-9000:], flush=True); return r
def bild(n): open(f'/tmp/bilder/{n}.png', 'wb').write(adb('exec-out', 'screencap', '-p'))
def texte(): adb('shell', 'uiautomator dump /sdcard/u.xml'); return adb('shell', 'cat /sdcard/u.xml').decode(errors='replace')
def tipp(t, warten=30):
    ende = time.time() + warten
    while time.time() < ende:
        for k in re.findall(r'<node [^>]*>', texte()):
            if re.search(r'(text|content-desc)="(%s)"' % t, k):
                x = list(map(int, re.findall(r'\d+', re.search(r'bounds="([^"]*)"', k)[1]))); adb('shell', f'input tap {(x[0]+x[2])//2} {(x[1]+x[3])//2}'); print('getippt:', t, flush=True); return True
        time.sleep(2)
    print('NICHT GEFUNDEN:', t, flush=True); return False
sh('dumpsys package com.android.chrome | grep versionName')
sh('echo "chrome --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'); sh('am set-debug-app --persistent com.android.chrome')
print(subprocess.run(['adb', 'install', '-r', 'android/test/app.apk'], capture_output=True, text=True))
sh(f'pm grant {P} android.permission.POST_NOTIFICATIONS'); sh('pm grant com.android.chrome android.permission.POST_NOTIFICATIONS')
sh('ping -c 2 -W 5 www.google.com | tail -2')
def start(): sh(f'am start -n {P}/com.google.androidbrowserhelper.trusted.LauncherActivity')
start(); time.sleep(5); bild('0-start'); time.sleep(20); bild('1-erster-start')
for _ in range(2):
    if 'funk-transporte.botvonjeremy88' not in texte().split('WebView')[0]: break
    print('Adresszeile noch da, noch einmal öffnen', flush=True)
    sh(f'am force-stop {P}'); sh('am force-stop com.android.chrome'); time.sleep(2); start(); time.sleep(22)
bild('1-app')
sh(f'pm get-app-links {P}'); sh('dumpsys activity activities | grep -i "ResumedActivity"')
tipp('Meldungen'); time.sleep(3); bild('2-meldungen'); tipp('Benachrichtigungen einschalten'); time.sleep(4); bild('3-frage')
tipp('Allow|Zulassen|Erlauben', 8); time.sleep(15); bild('4-eingeschaltet')
for _ in range(14):
    n = sh('dumpsys notification --noredact | grep -E "android.title|android.text="')
    if 'Benachrichtigungen sind an' in n: break
    time.sleep(6)
print('BENACHRICHTIGUNG ANGEKOMMEN:', 'Benachrichtigungen sind an' in n, flush=True)
sh('cmd statusbar expand-notifications'); time.sleep(2); bild('5-nachricht'); sh('cmd statusbar collapse'); time.sleep(1)
tipp('Alle ausschalten'); time.sleep(4); bild('6-aus')
tipp('Verabreden'); time.sleep(3); bild('7-verabreden')
sh('logcat -d -b crash | tail -30')
sh('logcat -d | grep -E "cr_|vtcfunk|GCM|Notification.*(chrome|funk)" | cut -c1-240 | tail -70')
sh(f'dumpsys notification | grep -A12 "{P}" | head -30')
