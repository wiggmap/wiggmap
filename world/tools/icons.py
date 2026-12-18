"""Generate an inline Lucide subset. Pass path to lucide-static/icons."""
from pathlib import Path
import sys,json,re
names='''compass panels-top-left scale gamepad-2 languages earth globe-2 users users-round bookmark
bookmark-check arrow-up-right arrow-down-right arrow-right arrow-left arrow-up arrow-down move-right chevron-down
chevron-right chevron-left chevrons-up-down chevron-up check x plus minus expand shrink
maximize minimize map-pin search shuffle scan search-x sun moon sunrise sunset orbit
clock-3 calendar-days calendar-check-2 rotate-ccw rotate-cw layers-3 layers mouse-pointer-2 hand mouse
crosshair map navigation-2 navigation telescope wave-sine eye loader-circle menu images
wallet wallet-cards circle-dollar-sign banknote coins coffee house building-2 train-front wifi
book-open book-marked briefcase-business scale shield-check heart-pulse cloud-sun cloud-moon
bird radio-tower notebook-pen notebook-text route trophy sparkles star flag medal target
send share-2 link-2 lock-keyhole key-round messages-square message-circle-heart handshake
mail mail-open copy square-pen trash-2 file-text info circle-help circle-check circle-x
ticket-check list-filter sliders-horizontal chart-no-axes-column chart-column-big gauge
external-link repeat-2 mountain-snow waypoints panel-left-close undo-2 radar plane plane-takeoff
pencil user-round user-round-plus audio-lines pause play ellipsis refresh-cw map-pinned
book-heart flower-2 badge-check fingerprint mouse-pointer-click save archive archive-restore
equal notepad-text clipboard-list history check-check hourglass arrow-left-right
shield-alert eye-off image focus lightbulb chef-hat layout-grid list heart navigation-2-off'''.split()
icons={}
for name in names:
    f=Path(sys.argv[1],name+'.svg')
    if not f.exists():
        print('Missing',name)
        continue
    icons[name]=re.sub(r'\s+',' ',f.read_text().split('>\n  <',1)[1].split('</svg>')[0].strip())
Path('world/lib/icons.js').write_text('// Lucide 0.468.0, see media/lucide.txt\nexport const icons='+json.dumps({k:'<'+v for k,v in icons.items()},indent=2)+'\n')
