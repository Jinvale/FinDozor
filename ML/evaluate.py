"""Сверяет ответы новой сети с сохранёнными тестами. Предсказания предыдущей версии уже в таблице."""
import csv
from detector import Detector, normalize
from sklearn.metrics import confusion_matrix
def read(name):
    with open(name,encoding='utf-8-sig') as f: return list(csv.DictReader(f))
def evaluate():
    net=Detector('model.npz')
    training=read('training.csv')+read('extra.csv')
    rows=read('results.csv')
    names=[normalize(r['text']) for r in training+rows]
    assert len(set(names))==len(names)
    for name in dict.fromkeys(r['test'] for r in rows):
        part=[r for r in rows if r['test']==name]
        y=[int(r['label']) for r in part]
        p=net.scores([r['text'] for r in part])
        for version,z in [('Старая',[int(r['old_label']) for r in part]),('Новая',(p>=net.cut).astype(int))]:
            tn,fp,fn,tp=confusion_matrix(y,z,labels=[0,1]).ravel()
            print(f'{name} / {version}: верно {tn+tp} из {len(y)}, ложных тревог {fp}, пропусков {fn}')
        print('Отличий от сохранённых ответов:',sum(int(r['new_label'])!=a for r,a in zip(part,z)))
if __name__=='__main__': evaluate()
