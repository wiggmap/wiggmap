#!/bin/sh
# Kyoto · Nesnad • Eizan Ropeway and Eiden Main Line train, both 1 January 2022
# CC BY 4.0, track selection, stabilization, grade, edit and H.264 encode.
set -eu
sha256sum -c <<'HASH'
a21c1d0ef6c0919c7eddd9dcc137ea7b7e64ea2ca187ca7cc461279329b7ee5b  eiden.webm
e405fcf560b970280302257af730b596f3cc9d11ded681a5aed031f162079e8c  yuki.webm
HASH
export OMP_NUM_THREADS=2
# limit scratch and CPU overhead
base="scale=1440:810:flags=bicubic,setsar=1"
stabilize(){
  if [ ! -s "$1.trf" ]; then
    ffmpeg -loglevel warning -nostdin -threads 2 -ss "$3" -t "$4" -i "$2" -an -filter_threads 1 -vf "$base,vidstabdetect=shakiness=7:accuracy=10:result=$1.trf" -f null -
  fi
}
stabilize spruce yuki.webm 0 7.20
stabilize pod yuki.webm 13.85 6.8
stabilize car eiden.webm 10.77 7.3
reframe="format=yuv444p,setpts=PTS-STARTPTS,fps=30"
vf="crop=1280:720:80:44,$reframe"
# Track the approaching carriage subtly, preserving its actual motion.
# As the green carriage moves past the lens, reveal the train interior with a short, feathered directional match.
push="scale=w='2*round(720*(1+.275*pow(clip((t-4)/2.65,0,1),2)))':h='2*round(405*(1+.275*pow(clip((t-4)/2.65,0,1),2)))':eval=frame:flags=bicubic,crop=1280:720:x='80+(iw-1440)*.965':y='44+(ih-810)*.38',setsar=1,$reframe"
drift="scale=w='2*round(720*(1+.115*pow(clip((1.45-t)/1.45,0,1),2)))':h='2*round(405*(1+.115*pow(clip((1.45-t)/1.45,0,1),2)))':eval=frame:flags=bicubic,crop=1280:720:x='80+(iw-1440)*.85':y='44+(ih-810)*.48',setsar=1,$reframe"
s="vidstabtransform=optalgo=gauss:smoothing=27:optzoom=0:maxangle=.025:maxshift=35:crop=black:input="
ffmpeg -loglevel warning -nostdin -y -threads 2 -t 7.2 -i yuki.webm -threads 2 -ss 13.85 -t 6.8 -i yuki.webm -threads 2 -ss 10.77 -t 7.3 -i eiden.webm -filter_complex_threads 2 -filter_complex "
 [0:v]$base,${s}spruce.trf,eq=contrast=1.025:brightness=0.005:saturation=.75,colorbalance=gm=.032:bm=-.012,$vf[first];
 [1:v]$base,${s}pod.trf,eq=contrast=1.31:brightness=.075:saturation=.72,colorbalance=gm=.023:bh=.075:bm=.005,$push[second];
 [2:v]$base,${s}car.trf,eq=contrast=1.02:brightness=.025:saturation=1.10,colorbalance=rm=.025:bm=-.015,$drift[last];
 [first][second]xfade=transition=fade:duration=0.70:offset=6.5,fps=30[forest];
 [forest][last]xfade=transition=custom:expr='lerp(A,B,clip(((1-P)*1.84-X/W-.055*(Y/H)-.04)/.73,0,1))':duration=0.40:offset=12.86,format=yuv420p,hqdn3d=1.6:1.9:2.1:2.5[o]" -map '[o]' -an -r 30 -c:v libx264 -preset veryfast -crf 22 -maxrate 3900k -bufsize 5800k -g 60 -threads 2 -movflags +faststart -metadata title="Kyoto — 2022-01-01" -metadata artist="Nesnad, CC BY 4.0" -metadata comment="Eizan ropeway and Eiden Main Line train. Edited, graded and stabilized for WiggMap." kyoto.mp4
ffprobe -loglevel error -show_entries stream=codec_name,codec_type,width,height,r_frame_rate:format=duration,size -of compact kyoto.mp4
ffmpeg -loglevel error -threads 2 -i kyoto.mp4 -filter_threads 1 -vf 'fps=1,scale=256:144,tile=4x5' -frames:v 1 -q:v 3 -y kyoto2.jpg
