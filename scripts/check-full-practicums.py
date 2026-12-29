from pathlib import Path
import json,ast
from collections import Counter
checks=Counter()
for f in sorted(Path("content/practicum-verifiers").glob("*.json")):
 v=json.loads(f.read_text()); checks[v["mode"]]+=1
 if v["mode"]=="browser":
  x=v["exercise"];scope={};exec(compile(x["solution"],str(f),"exec"),scope)
  for c in x["checks"]:
   assert bool(eval(c["expression"],scope)),(f,c)
   checks["browser checks"]+=1
  try:
   starter={};exec(compile(x["starter"],str(f),"exec"),starter)
   passed=[]
   for c in x["checks"]:
    try: passed.append(bool(eval(c["expression"],starter)))
    except Exception: passed.append(False)
   assert not all(passed),f
  except (NotImplementedError,SyntaxError,NameError,TypeError,ValueError,AttributeError):pass
 elif v["mode"]=="local":
  ast.parse(v["starter"]);ast.parse(v["validator"]);checks["local rules"]+=len(v["rules"])
 elif v["mode"]=="case":checks["case fields"]+=len(v["task"]["fields"])
print(dict(checks))
