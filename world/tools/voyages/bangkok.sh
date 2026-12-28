#!/usr/bin/env bash
# Use local, lawfully obtained source videos. See project-brain/cote-fenetre.md
set -euo pipefail
select_cut(){
 local label="$1" ss="$2" d="$3"
 ffmpeg -hide_banner -loglevel error -y -threads 2 -filter_threads 1 -ss "$ss" -i "$label-source.mp4" -t "$d" -vf 'scale=1280:720:flags=lanczos,setsar=1' -an -map 0:v:0 -c:v libx264 -preset fast -crf "${CRF:-19}" -maxrate "${MAX:-3300k}" -bufsize 4000k -pix_fmt yuv420p -threads 2 -movflags +faststart "$label.mp4"
}
select_cut p11 0.3 6.2
select_cut p12 0.1 4.5
select_cut p21 0.15 10.1
fly(){
 local progress="$1" anchorX="$2" anchorY="$3"
 local x0="W*($anchorX)*($progress)" y0="H*($anchorY)*($progress)"
 local x1="W*(1-(1-($anchorX))*($progress))" y1="H*(1-(1-($anchorY))*($progress))"
 printf "perspective=x0='%s':y0='%s':x1='%s':y1='%s':x2='%s':y2='%s':x3='%s':y3='%s':eval=frame:interpolation=cubic" "$x0" "$y0" "$x1" "$y0" "$x0" "$y1" "$x1" "$y1"
}
# The second view pitches up. Counter it by tracking the central carriageway.
A="$(fly '0.19*on/149+0.22*pow(on/149,6)' '0.502' '0.70')"
B="$(fly '0.05+0.12*(1-exp(-on/12))+0.173*on/111+0.10*pow(on/111,6)' '0.534' '0.87+0.12*on/111')"
C="$(fly '0.042*(1-exp(-on/14))' '0.52' '0.46')"
# A brief focus pull masks the two cuts. No interpolated or reversed action.
ffmpeg -v error -y -threads 2 -i p11.mp4 -threads 2 -i p12.mp4 -threads 2 -i p21.mp4 -filter_complex_threads 2 -filter_complex "
[0:v]fps=25,trim=end_frame=150,setpts=N/(25*TB),${A},format=yuv444p,fps=25[a];
[1:v]fps=25,trim=end_frame=112,setpts=N/(25*TB),${B},colorbalance=rm=0.024:gm=0.007:bm=-0.039,format=yuv444p,fps=25[b];
[2:v]trim=end_frame=256,settb=1/25,setpts=N,fps=25,trim=end_frame=256,${C},format=yuv444p,fps=25[c];
[a][b]xfade=transition=custom:expr='B+(A-B)*clip((P-0.4)/0.2,0,1)':duration=0.36:offset=5.64,fps=25[ab];
[ab][c]xfade=transition=custom:expr='B+(A-B)*clip((P-0.4)/0.2,0,1)':duration=0.36:offset=9.76,
 gblur=sigma=2:enable='between(t,5.64,6)+between(t,9.76,10.12)',
 gblur=sigma=4:enable='between(t,5.72,5.92)+between(t,9.84,10.04)',
 gblur=sigma=12:enable='between(t,5.78,5.86)+between(t,9.90,9.98)',
 format=yuv420p[out]" -map '[out]' -an -threads 2 -c:v libx264 -preset fast -crf 20 -maxrate 2860k -bufsize 3000k -movflags +faststart bangkok.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,avg_frame_rate,duration -of compact bangkok.mp4
ls -lh bangkok.mp4
