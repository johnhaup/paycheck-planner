#!/bin/zsh
# frames.sh <video> <from seconds> <duration> <fps> <out.jpg>: a contact sheet of the frames, streamed (no decoded video on disk)
ffmpeg -loglevel error -y -ss $2 -t $3 -i $1 -vf "fps=$4,scale=200:-1,tile=${6:-10}x${7:-2}" -frames:v 1 $5
