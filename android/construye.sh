#!/usr/bin/env bash
# Crea el APK de Hormiguita, sin Android Studio.
#
#   sudo apt install openjdk-21-jdk-headless aapt dalvik-exchange zipalign apksigner
#   LLAVE=ruta/hormiguita.jks CLAVE=ruta/clave.txt android/construye.sh
#
# La llave firma el APK. Android solo acepta una actualización firmada con la misma llave de siempre, y quien
# la tenga puede hacerse pasar por la app: va fuera del repositorio. Para subir de versión, cambia VERSION y sube NUMERO.
set -euo pipefail
VERSION=1.0
NUMERO=1
# Android 14, publicado en Maven Central: es lo más nuevo que entiende el aapt2 de Ubuntu y trae todo lo que se usa.
ANDROID=14-robolectric-10818077
SUMA=94b1490a891e9be559aa35c87cd8a0c163f32d83

aqui=$(cd "$(dirname "$0")" && pwd); raiz=$(dirname "$aqui"); sale=$aqui/salida; obra=$sale/obra
: "${LLAVE:?Falta LLAVE: la ruta del archivo .jks}" "${CLAVE:?Falta CLAVE: la ruta del archivo con la contraseña}"
rm -rf "$obra"; mkdir -p "$obra"/{www,gen,clases,assets}

jar=$sale/android-$ANDROID.jar
[ -f "$jar" ] || curl -fsSL -o "$jar" "https://repo1.maven.org/maven2/org/robolectric/android-all/$ANDROID/android-all-$ANDROID.jar"
echo "$SUMA  $jar" | sha1sum -c --quiet
unzip -q "$jar" AndroidManifest.xml resources.arsc -d "$obra/marco" # aapt2 no acepta el .jar completo
(cd "$obra/marco" && zip -q -0 ../marco.apk AndroidManifest.xml resources.arsc)

# Los archivos de la app. sw.js, el manifiesto y las pantallas de arranque solo sirven en el navegador.
mkdir -p "$obra/assets/www/iconos"
cp -r "$raiz"/{index.html,css,js,fuentes} "$obra/assets/www/"
cp "$raiz"/iconos/icono{.svg,-180.png,-192.png} "$obra/assets/www/iconos/"
sed -i '/rel="manifest"/d' "$obra/assets/www/index.html"

aapt2 compile --dir "$aqui/res" -o "$obra/res.zip"
aapt2 link -I "$obra/marco.apk" --manifest "$aqui/AndroidManifest.xml" -A "$obra/assets" --java "$obra/gen" -o "$obra/app.apk" \
  --min-sdk-version 26 --target-sdk-version 36 --version-code "$NUMERO" --version-name "$VERSION" "$obra/res.zip"
javac -nowarn -Xlint:-options -encoding UTF-8 --release 8 -cp "$jar" -d "$obra/clases" \
  $(find "$aqui/java" "$obra/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$obra/classes.dex" "$obra/clases"
(cd "$obra" && zip -q -j app.apk classes.dex)
zipalign -f -p 4 "$obra/app.apk" "$obra/alineada.apk"
apksigner sign --ks "$LLAVE" --ks-pass "file:$CLAVE" --min-sdk-version 26 --out "$sale/hormiguita-$VERSION.apk" "$obra/alineada.apk"
rm -f "$sale/hormiguita-$VERSION.apk.idsig"
echo "Listo: $sale/hormiguita-$VERSION.apk"
