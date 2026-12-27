"""Adds a 36 → 18 → 4 MLP. Input is the saved financial model and extra.csv."""
import numpy as np,csv
from detector import normalize,scenario
from sklearn.neural_network import MLPClassifier
from threadpoolctl import threadpool_limits

def fit():
    with open('extra.csv',encoding='utf-8-sig') as file: data=list(csv.DictReader(file))
    x=np.array([scenario(normalize(r['text'])) for r in data],dtype=float)
    y=np.array([int(r['class']) for r in data])
    net=MLPClassifier(hidden_layer_sizes=(18,),activation='relu',solver='lbfgs',alpha=.45,max_iter=1500,tol=.0005,random_state=1517)
    net.fit(x,y)
    assert net.classes_.tolist()==[0,1,2,3]
    params=dict(np.load('model.npz',allow_pickle=False))
    params.update(new_w=net.coefs_[0],new_b=net.intercepts_[0],out_w=net.coefs_[1],out_b=net.intercepts_[1])
    np.savez_compressed('model.npz',**params)
    print('Дополнительная сеть обучена на',len(x),'текстах')
if __name__=='__main__':
    with threadpool_limits(limits=1):fit()
