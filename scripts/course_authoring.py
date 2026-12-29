"""Optional author helper for bilingual course manifests. Run from repository root.
Supply original lesson content and verified sources; validate generated manifests with npm run content:check.
"""
import json
import random
from pathlib import Path
def L(ru,en): return {'ru':ru,'en':en}
def pair(s): return L(*s.split(' | ',1))
def lesson(id,title,focus,sections,artifacts,steps,practice,quiz,interactive=None):
    return dict(id=id,title=pair(title),summary=pair(focus),sections=[(pair(h),pair(t)) for h,t in sections],artifacts=[(pair(h),pair(t)) for h,t in artifacts],steps=steps,practice=pair(practice),quiz=quiz,interactive=interactive)
def make(id,direction,title,summary,requires,lessons,video,guide,project):
    name,author,url,vid=video; gn,ga,gu=guide; mid=id+'-module'
    ls=[]
    for i,x in enumerate(lessons):
        blocks=[{'id':'video','type':'youtube-lecture','videoId':vid,'title':L(name,name),'author':author,'language':'en','source':url},{'id':'video-focus','type':'markdown','text':x['summary']}]
        blocks += [{'id':f'theory-{j+1}','type':'theory','heading':h,'text':t} for j,(h,t) in enumerate(x['sections'])]
        blocks += [{'id':'independent-practice','type':'theory','heading':L('Самостоятельная работа','Independent practice'),'text':x['practice']}]
        case={'id':x['id']+'-case','title':L('Практический разбор','Practical case study'),'brief':L('Исследуйте материалы учебного проекта и обоснуйте каждое решение.','Review the fictional project records and justify each decision.'),'artifacts':[{'id':f'evidence-{j+1}','label':h,'content':t} for j,(h,t) in enumerate(x['artifacts'])],'steps':[]}
        for j,(q,ch,correct,exp) in enumerate(x['steps']):
            case['steps'].append({'id':f'step-{j+1}','question':pair(q),'choices':[{'id':f'choice-{k}','label':pair(c)} for k,c in enumerate(ch)],'correct':f'choice-{correct}','explanation':pair(exp)})
        q,ch,correct,exp=x['quiz']
        record={'id':x['id'],'title':x['title'],'summary':x['summary'],'minutes':65,'prerequisites':[ls[-1]['id']] if ls else [],'blocks':blocks,'casePractice':case,'quiz':{'question':pair(q),'choices':[pair(c) for c in ch],'answer':correct,'explanation':pair(exp)}}
        rng=random.Random('sec-course-v1:'+x['id'])
        for step in case['steps']: rng.shuffle(step['choices'])
        qrec=record['quiz']; correct=qrec['choices'][qrec['answer']];rng.shuffle(qrec['choices']);qrec['answer']=qrec['choices'].index(correct)
        if x['interactive']:record['interactive']=x['interactive']
        ls.append(record)
    pt,ps,st,data,deliver,criteria=project
    d={'id':id,'direction':direction,'requires':requires,'module':mid,'modules':[{'id':mid,'title':pair(title),'lessons':[x['id'] for x in ls]}],'release':'1.0.0','title':pair(title),'track':pair(title),'summary':pair(summary),'observations':[],'sources':[{'id':'source-video','title':L(name,name),'author':author,'href':url,'usage':'reference'},{'id':'source-guide','title':L(gn,gn),'author':ga,'href':gu,'usage':'reference'}],'lessons':ls,'project':{'id':id+'-project','title':pair(pt),'summary':pair(ps),'steps':[pair(s) for s in st],'brief':{'data':pair(data),'deliverables':pair(deliver),'criteria':pair(criteria),'lessons':[x['id'] for x in ls]}}}
    Path('content/courses/'+id+'.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
