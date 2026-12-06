"""אימות מילולי: כל claim בסיפורי data.js חייב להופיע מילה במילה בערך בוויקיפדיה העברית.
הרצה: python3 tools/verify-stories.py   (קוד יציאה 1 אם יש טענה שלא נמצאה)"""
import re,json,sys,time,urllib.request,urllib.parse,pathlib
UA={'User-Agent':'ShabbatTrailsBuilder/1.0 (story verification)'}
src=pathlib.Path(__file__).resolve().parent.parent/'data.js'
js=src.read_text(encoding='utf-8')
def raw(title,depth=0):
    u='https://he.wikipedia.org/wiki/'+urllib.parse.quote(title.replace(' ','_'))+'?action=raw'
    for i in range(4):
        try: t=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read().decode('utf-8');break
        except Exception as e: time.sleep(3*(i+1))
    else: return ''
    m=re.match(r'\s*#(?:הפניה|REDIRECT)\s*\[\[([^\]|#]+)',t,re.I)
    return raw(m.group(1),depth+1) if m and depth<3 else t
def clean(t):
    t=re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]',r'\1',t)
    t=re.sub(r"'{2,}",'',t); t=t.replace('ְ','')
    return re.sub(r'[֑-ׇ]','',t)   # בלי ניקוד
fail=0
checked=0
for chunk in js.split("{id:'")[1:]:
    tid=chunk.split("'",1)[0]; title=re.search(r"wiki:'([^']+)'",chunk).group(1); story=chunk.split('story:',1)[1]
    text=clean(raw(title)); time.sleep(1.5)
    if not text: print(f'{tid}: הערך "{title}" לא נטען'); fail+=1; continue
    for c in re.findall(r"claims:\[([^\]]*)\]",story):
        for claim in re.findall(r"'([^']+)'",c):
            ok=claim in text
            print(f"{tid:9} {'נמצא' if ok else 'לא נמצא'}: {claim}")
            fail+=not ok; checked+=1
if not checked: print('לא נמצאו טענות לבדיקה'); sys.exit(1)
print('סיכום:', 'הכול נמצא' if not fail else f'{fail} טענות לא נמצאו')
sys.exit(1 if fail else 0)
