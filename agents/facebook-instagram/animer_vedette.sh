#!/bin/sh
# Produit en vedette en courte vidéo verticale (Reel de 8 s) : la story 1080x1920
# (rendre_story.js) avec un lent zoom avant, un fondu d'ouverture et une musique originale.
# Usage : sh animer_vedette.sh story.png musique.mp3 sortie.mp4
set -e
ffmpeg -loglevel error -y -loop 1 -framerate 30 -i "$1" -i "$2" -filter_complex \
  "[0:v]scale=2160:3840,zoompan=z='1+0.06*on/240':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=240:s=1080x1920:fps=30,fade=t=in:st=0:d=0.6,format=yuv420p[v];[1:a]atrim=0:8,afade=t=out:st=7:d=1[a]" \
  -map "[v]" -map "[a]" -t 8 -c:v libx264 -preset medium -crf 20 -c:a aac -b:a 160k -movflags +faststart "$3"
echo "$3"
