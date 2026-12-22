#!/usr/bin/env bash
# Composite for the WiggMap app only. See credits.md. The two street views
# do not claim to be the same carriage or place. No fabricated frames or audio.
set -euo pipefail
export OMP_NUM_THREADS=2
out=lisbon.mp4
w=.
sha256sum -c <<'HASH'
3e5848896768145ab399446fcc6a31bcd36d8796e16b32bb29aac62c58ece195  high.mp4
27b73b92a0eae1e9476508e6efa41255ad6ea65cdfe5ff0e4e5eeedd8ff734d4  low.mp4
48c8197d8a210c3678d615673c61fe8efa7e08b46bb3258aecfe9525ef3eb550  bica.webm
HASH
ffmpeg -v error -threads 2 -ss 64 -to 96 -i "bica.webm" -map 0:v:0 -map '0:a:0?' -c copy -avoid_negative_ts make_zero -y bica-window.webm
sha256sum "$w/high.mp4" "$w/low.mp4" bica-window.webm
# Aerial and approach retimed from 25 to 30. Bica remains at natural speed.
ffmpeg -v error -threads 2 -filter_threads 1 -ss 17 -t 11.7 -i bica-window.webm -an -vf "scale=1440:810,vidstabdetect=shakiness=4:accuracy=10:result=$w/bica.trf" -fps_mode passthrough -enc_time_base 1:1000 -f null -
ffmpeg -v warning -filter_complex_threads 2 -threads 2 -t 5.48 -i "$w/high.mp4" -threads 2 -ss 10 -t 5.60 -i "$w/low.mp4" -threads 2 -ss 17 -t 11.7 -i bica-window.webm -filter_complex "
[0:v]settb=AVTB,setpts=PTS-STARTPTS,
scale=2048:1152:flags=lanczos,
eq=contrast=1.15:saturation=1.1:brightness=-0.018,
colorbalance=rs=-.012:gh=0.012:bh=-.032,
crop=1440:810:'116+234*(t/5.48)^1.5':'126+20*(t/5.48)+188*(t/5.48)^13',
scale=1280:720:flags=lanczos,setsar=1,format=yuv420p,setpts=N/(30*TB),fps=30[high];
[1:v]settb=AVTB,setpts=PTS-STARTPTS,
crop=1456:820:'300-172*pow(t/5.6,1.56)':'78+54*(1-exp(-t*3))+127*pow(t/5.6,1.32)',
scale=1280:720:flags=lanczos,
eq=contrast=0.97:saturation=1.09:brightness=0.005,
setsar=1,format=yuv420p,setpts=N/(30*TB),fps=30[low];
[2:v]settb=AVTB,setpts=PTS-STARTPTS,scale=1440:810,
vidstabtransform=input=$w/bica.trf:smoothing=8:optalgo=gauss:maxshift=19:maxangle=0.009:optzoom=0:zoom=6,scale=1280:720:flags=lanczos,
eq=contrast=0.95:saturation=1.09:brightness=-0.015,
colorbalance=rs=-.013:gs=.011:bh=-.04,
setsar=1,format=yuv420p,fps=30[inside];
[high][low]xfade=transition=fade:duration=0.40:offset=4.13333[cut];
[cut][inside]xfade=transition=fade:duration=0.26667:offset=8.50[sequence];
[sequence]split=2[a][b];
[a]gblur=sigma=2:sigmaV=14:steps=2:enable='between(t,3.8,4.9)+between(t,8.2,9.1)'[soft];
[soft][b]blend=all_expr='B+(A-B)*(exp(-pow((T-4.33)*5,2))+exp(-pow((T-8.6333)*8,2)))':enable='between(t,3.8,4.9)+between(t,8.2,9.1)',format=yuv420p[out]" -map '[out]' -an -threads 2 -c:v libx264 -preset veryfast -crf 20 -maxrate 2600k -bufsize 3000k -movflags +faststart -g 60 -t 20 -y "$out"
ffmpeg -v error -threads 2 -filter_threads 1 -i "$out" -vf "fps=1,scale=256:144,tile=4x5" -frames:v 1 -pix_fmt yuvj420p -q:v 3 -y alternate3.jpg
ffprobe -v error -show_entries format=duration,size "$out"
