"""Повторное обучение из training.csv. Тестовые файлы не читаются."""
from detector import *
from sklearn.neural_network import MLPClassifier
from threadpoolctl import threadpool_limits
import csv
def fit(t,y,train,valid=None,save=None,cut=.5):
    vec=make_vecs()
    X=transform(t[train],vec,True)
    if valid is not None: Xv=transform(t[valid],vec)
    result=[]; params={}
    for k,seed in enumerate([31,73,2026]):
        net=MLPClassifier(hidden_layer_sizes=(24,8),alpha=.12,learning_rate_init=.004,batch_size=160,
            max_iter=85,random_state=seed,tol=.0015,n_iter_no_change=5)
        net.fit(X,y[train])
        if valid is not None: result.append(net.predict_proba(Xv)[:,1])
        if save:
            for j,(w,b) in enumerate(zip(net.coefs_,net.intercepts_)):
                params[f'w{k}_{j}']=w
                params[f'b{k}_{j}']=b
    if save:
        for i,v in enumerate(vec):
            params[f'voc{i}']=json.dumps({a:int(b) for a,b in v.vocabulary_.items()},ensure_ascii=False)
            params[f'idf{i}']=v.idf_
        np.savez_compressed(save,threshold=cut,count=k+1,**params)
    if valid is not None: return np.where([windfall(normalize(x))[0] for x in t[valid]],1.,np.where([context(normalize(x))[0] for x in t[valid]],np.mean(result,axis=0),0.))

def main():
    with open('training.csv',encoding='utf-8-sig') as f: data=list(csv.DictReader(f))
    t=np.array([r['text'] for r in data])
    y=np.array([int(r['label']) for r in data])
    # Испытания модели выполняются отдельно, см. evaluate.py
    fit(t,y,np.arange(len(y)),save='model.npz',cut=.50)
    print('Обучены три сети на',len(y),'примерах')
if __name__=='__main__':
    with threadpool_limits(limits=1): main()
