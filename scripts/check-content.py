#!/usr/bin/env python3
"""Syntax-check all curriculum code. Optionally execute reviewed built-in examples locally.

Do NOT use --execute-reviewed on untrusted contributor code or in privileged PR jobs.
The web application itself runs learner code only in its isolated browser worker.
"""
import argparse
import ast
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
ALLOWED_IMPORTS = {"math","statistics","collections","random","re","cmath","csv","io","unicodedata","pathlib","json","hashlib","hmac","itertools","functools","operator","heapq","bisect","datetime","decimal","fractions","string","typing"}
BANNED_CALLS = {"eval","exec","compile","__import__","getattr","setattr","globals","locals","open","input","breakpoint"}
HARNESS = r"""
import contextlib,io,json,sys
data=json.loads(sys.stdin.read())
scope={"__name__":"__main__"}
exec(compile(data["plot_helper"],"<plot helper>","exec"),scope)
out=io.StringIO()
try:
  with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
    exec(compile(data["code"],"<reviewed curriculum>","exec"),scope)
    checks=[bool(eval(compile(expr,"<check>","eval"),scope)) for expr in data.get("checks",[])]
  print(json.dumps({"checks":checks,"output":out.getvalue()[:8192]}))
except Exception as exc:
  print(json.dumps({"error":type(exc).__name__+": "+str(exc)[:300]}))
"""

def syntax(code, mode="exec"):
    return ast.parse(code, mode=mode)

def review_browser(code, mode="exec"):
    tree=syntax(code,mode)
    for node in ast.walk(tree):
        if isinstance(node,ast.Import):
            if any(alias.name.split(".")[0] not in ALLOWED_IMPORTS for alias in node.names): raise ValueError("Non-stdlib import in browser task")
        elif isinstance(node,ast.ImportFrom):
            if node.level or (node.module or "").split(".")[0] not in ALLOWED_IMPORTS: raise ValueError("Non-stdlib import in browser task")
        elif isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id in BANNED_CALLS:
            raise ValueError("Unreviewed dynamic or filesystem call")
    return tree

def execute(code,checks,folder):
    # Only reviewed project-authored content. Separate, short-lived interpreter with a minimal environment.
    result=subprocess.run([sys.executable,"-I","-S","-c",HARNESS],input=json.dumps({"code":code,"checks":checks,"plot_helper":(ROOT/"app/practice/plot_helpers.py").read_text(encoding="utf-8")}),
        text=True,capture_output=True,timeout=6,cwd=folder,env={"PATH":os.environ.get("PATH",""),"PYTHONIOENCODING":"utf-8"})
    if result.returncode: raise ValueError(f"Interpreter exited {result.returncode}")
    output=json.loads(result.stdout)
    if output.get("error"): raise ValueError(output["error"])
    return output

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--execute-reviewed",action="store_true",help="execute only reviewed project-authored browser solutions/examples; never on an untrusted PR")
    args=parser.parse_args()
    errors=[];courses=lessons=examples=local=exercises=checks=executed=starters=0
    with tempfile.TemporaryDirectory(prefix="sadsol-content-") as directory:
      for path in sorted((ROOT/"content/courses").glob("*.json")):
        course=json.loads(path.read_text(encoding="utf-8"));courses+=1;lessons+=len(course["lessons"])
        for item in [*course["lessons"], *([course["project"]] if course.get("project") else [])]:
          ident=f"{course['id']}/{item['id']}"
          for block in item.get("blocks",[]):
            if block["type"]!="code":continue
            examples+=1
            try:
              syntax(block["code"])
              if block.get("runtime")=="local":
                local+=1
              elif args.execute_reviewed:
                review_browser(block["code"]); output=execute(block["code"],[],directory); executed+=1
                if "expectedOutput" in block and output["output"].strip()!=block["expectedOutput"].strip():raise ValueError("unexpected stdout")
            except Exception as exc:errors.append(f"{ident}/{block['id']}: {exc}")
          for exercise in (item.get("exercise"), item.get("transfer")):
            if not exercise:continue
            exercises+=1;checks+=len(exercise["checks"])
            try:
              syntax(exercise["starter"]);syntax(exercise["solution"])
              expressions=[check["expression"] for check in exercise["checks"]]
              for expression in expressions:syntax(expression,"eval")
              if args.execute_reviewed:
                review_browser(exercise["solution"])
                for expression in expressions:review_browser(expression,"eval")
                output=execute(exercise["solution"],expressions,directory);executed+=1
                if not all(output["checks"]):raise ValueError(f"failed reference solution checks {output['checks']}")
                review_browser(exercise["starter"])
                starters+=1
                # An incomplete starter may raise (e.g. a named result is not yet defined).
                # It must never earn every check before the learner edits it.
                try:
                  starter_result=execute(exercise["starter"],expressions,directory)
                except ValueError:
                  starter_result=None
                if starter_result is not None and all(starter_result["checks"]):
                  raise ValueError("starter already passes all checks")
            except Exception as exc:errors.append(f"{ident}/{exercise['id']}: {exc}")
    print(f"{courses} courses; {lessons} lessons; {examples} code examples ({local} local); {exercises} exercises; {checks} check expressions; {executed} reviewed executions; {starters} starters verified incomplete")
    for error in errors:print(error,file=sys.stderr)
    return bool(errors)

if __name__=="__main__":sys.exit(main())
