import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { api } from '../api.js'
import { homeKinds } from '../labels.js'
import { useOpenProject } from '../openProject.js'
import { Card, useToast } from '../ui.jsx'
import hero from '../assets/hero.jpg'
import house1 from '../assets/house1.jpg'
import house2 from '../assets/house2.jpg'
import house3 from '../assets/house3.jpg'
import './Home.css'

const pictures = [house1, house2, house3]
const features = [
  ['ai', 'AI Архитектор', 'Опишите дом мечты', '/studio?tool=architect'],
  ['plan', '2D План', 'Чертёж дома', '?view=2d'],
  ['cube', '3D Дизайн', 'Дом в объёме', '?view=3d'],
  ['walk', 'Прогулка', 'Прогуляйтесь по дому', '/studio?tool=walk'],
  ['facade', 'Экстерьер', 'Измените фасад', '#exterior']
]
const more = [
  ['sofa', 'Мебель', 'Расстановка мебели', '?side=furniture'],
  ['tree', 'Ландшафт', 'Участок, бассейн и гараж', '/studio?tool=terrain'],
  ['pdf', 'PDF Экспорт', 'Чертёж на печать', '/studio?tool=pdf']
]

// Главная страница
export default function Home() {
  const toast = useToast()
  const openProject = useOpenProject()
  const [result, setResult] = useState(null)

  useEffect(() => { api.homes({ page: 1, pageSize: 3 }).then(setResult).catch((e) => toast(e.message, true)) }, [])

  const tiles = (list) => list.map(([icon, title, text, path]) => (
    <button key={path} className="tile" onClick={() => openProject(path)}>
      <i><Icon name={icon} /></i><span><b>{title}</b><small>{text}</small></span><em>→</em>
    </button>
  ))

  return (
    <div className="home">
      <section className="hero" style={{ backgroundImage: `url(${hero})` }}>
        <h1>Создайте дом своей мечты <br />с помощью <span>AI технологий</span></h1>
        <p>Планируйте, проектируйте и смотрите свой будущий дом в 3D.</p>
        <Link to="/homes/new" className="button">Начать проект →</Link>
      </section>

      <div className="tiles">{tiles(features)}</div>

      <div className="home-row">
        <Card title="Мои проекты" extra={<Link to="/projects">Все проекты →</Link>}>
          {result?.data.length === 0 && <p className="muted">Проектов пока нет. Нажмите «Начать проект».</p>}
          <div className="projects">
            {result?.data.map((home, i) => (
              <Link key={home.id} to={`/homes/${home.id}`} className="project">
                <img src={pictures[i]} alt="" />
                <b>{home.name}</b>
                <small>{homeKinds[home.kind]}</small>
                <small>{new Date(home.createdAt).toLocaleDateString('ru-RU')}</small>
              </Link>
            ))}
          </div>
        </Card>
        <Card title="Статистика">
          <div className="count">{result?.totalRecords ?? '…'}</div>
          <p className="muted count-text">Проектов</p>
        </Card>
      </div>

      <Card title="Функции"><div className="tiles">{tiles(more)}</div></Card>
    </div>
  )
}
