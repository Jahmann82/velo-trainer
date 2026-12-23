# Prüft, dass keine Funktion versehentlich doppelt definiert ist (spätere Definition überschreibt still die frühere)
import re,sys
from collections import Counter
s=open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../index.html').read()
js=s.split('<script>')[1].split('<'+'/scr'+'ipt>')[0]
ALLOWED={'btConnect','btDisconnect','btSetup','onCPResp','onDisc','parseCSC','parseIBD','reconnect','renderHistory','renderSensors','trainerCtl','updSensorVals','updSensorsUI'}
d={k for k,v in Counter(re.findall(r'\bfunction ([A-Za-z_$][\w$]*)\s*\(',js)).items() if v>1}
bad=sorted(d-ALLOWED)
print('Doppelte Funktionen (gewollt, M4-Overrides):',len(d&ALLOWED),'· ungewollt:',bad or 'keine')
sys.exit(1 if bad else 0)
