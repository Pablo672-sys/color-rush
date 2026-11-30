# COLOR RUSH
Jogo arcade 3D mobile em Three.js, com PWA para iPhone/Android e fluxo de APK via GitHub Actions.

## Publicar no GitHub Pages
1. Crie um repositório `color-rush`.
2. Envie todos os arquivos desta pasta para a raiz.
3. Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
4. Abra o endereço publicado no Safari do iPhone.
5. Compartilhar → Adicionar à Tela de Início.

## Gerar APK Android
O workflow `.github/workflows/android-apk.yml` gera um APK de depuração:
1. Envie os arquivos ao GitHub.
2. Abra Actions → Build Android APK → Run workflow (ou faça push na `main`).
3. Baixe o artefato `Color-Rush-APK` quando terminar.
4. O `app-debug.apk` pode ser instalado em Android.

## Controles
Celular: deslize para esquerda/direita. PC: setas ou A/D.

## Nota
Three.js é carregado de CDN; a primeira abertura precisa de internet para baixar a biblioteca. O jogo e os recursos locais ficam em cache para reaberturas.
