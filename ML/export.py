"""Generate offline browser inference from detector.py and model.npz."""
import ast,json,base64,numpy as np,re
from pathlib import Path
src=Path('detector.py').read_text()
def js(x):
 return json.dumps(x,ensure_ascii=False,separators=(',',':'))
def regex(pattern,flag='u'):
 # JS \b and \w only cover ASCII. Translate Python word boundaries.
 p=pattern.replace(r'\w',r'[\p{L}\p{N}_]').replace(r'\b',r'(?:(?<![\p{L}\p{N}_])(?=[\p{L}\p{N}_])|(?<=[\p{L}\p{N}_])(?![\p{L}\p{N}_]))').replace('/',r'\/')
 return '/'+p+'/'+flag
def expr(n):
 if isinstance(n,ast.Constant):return js(n.value)
 if isinstance(n,ast.Name):return n.id
 if isinstance(n,(ast.Tuple,ast.List)):return '['+','.join(map(expr,n.elts))+']'
 if isinstance(n,ast.Starred):return '...'+expr(n.value)
 if isinstance(n,ast.Subscript):return expr(n.value)+'.at('+expr(n.slice)+')'
 if isinstance(n,ast.UnaryOp):return ('!' if isinstance(n.op,ast.Not) else '-')+'('+expr(n.operand)+')'
 if isinstance(n,ast.BoolOp):return '('+(' && ' if isinstance(n.op,ast.And) else ' || ').join(map(expr,n.values))+')'
 if isinstance(n,ast.BinOp) and isinstance(n.op,ast.Mult):return '('+expr(n.left)+'*'+expr(n.right)+')'
 if isinstance(n,ast.Compare):return '('+expr(n.left)+{ast.Gt:'>',ast.GtE:'>='}[type(n.ops[0])]+expr(n.comparators[0])+')'
 if isinstance(n,ast.ListComp):
  pat=n.generators[0].iter.args[0].value
  return 'Array.from(s.matchAll('+regex(pat,'gu')+'),m=>Number(m[1]??m[0]))'
 if isinstance(n,ast.Call):
  name=ast.unparse(n.func)
  if name in ['hit','has','re.search']:return regex(n.args[0].value)+'.test(s)'
  if name=='re.sub':return 's.replace('+regex(n.args[0].value,'gu')+',(_,x)=>String(+x*1000))'
  if name=='bool' and ast.unparse(n.args[0])=='rates':return '(rates.length>0)'
  if name=='bool':return 'Boolean('+expr(n.args[0])+')'
  if name=='max':return 'Math.max(0,...rates)'
  if name=='len':return expr(n.args[0])+'.length'
  if name=='sum':return expr(n.args[0])+'.filter(Boolean).length'
  if name=='any':return expr(n.args[0])+'.some(Boolean)'
  if name in ['context','windfall']:return name+'(s)'
 raise ValueError(ast.dump(n))
def body(ops,ind):
 out=''
 for n in ops:
  if isinstance(n,ast.Assign):out+=ind+' = '.join(map(expr,n.targets))+' = '+expr(n.value)+';\n'
  elif isinstance(n,ast.If):out+=ind+'if ('+expr(n.test)+') {\n'+body(n.body,ind+'  ')+ind+'}\n'
  elif isinstance(n,ast.Return):out+=ind+'return '+expr(n.value)+';\n'
  elif not isinstance(n,(ast.Expr,ast.FunctionDef)):raise ValueError(n)
 return out
out=Path('inference.js').read_text()
for f in ast.parse(src).body:
 if getattr(f,'name','') in ['transfer_request','unrelated','grounded','windfall','context','signals','scenario']:
  vs=sorted(set(n.id for n in ast.walk(f) if isinstance(n,ast.Name) and isinstance(n.ctx,ast.Store))-{'s','x','v'})
  out+='\nfunction '+f.name+'(s) {\n  let '+','.join(vs)+';\n'+body(f.body,'  ')+'}\n'
out+='\n})();\n'
target=Path('../FinDozor')
target.mkdir(exist_ok=True)
(target/'engine.js').write_text(out.replace('private','privatePay'))
with np.load('model.npz',allow_pickle=False) as m:
 def data(k):
  return base64.b64encode(m[k].astype('<f4').tobytes()).decode('ascii')
 names=['idf0','idf1']+[f'{w}{i}_{j}' for i in range(3) for j in range(3) for w in ('w','b')]
 pp={'v':[json.loads(str(m['voc'+str(i)])) for i in (0,1)],'cut':float(m['threshold']),'d':[data(k) for k in names]}
 extra=[m[name].tolist() for name in ('new_w','new_b','out_w','out_b')]
 (target/'weights.js').write_text('globalThis.fdAux='+js(extra)+';\n'+'globalThis.loadFinWeights = () => ('+js(pp)+');\n')
