import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import Icon from '../Icon.jsx'
import { homeKinds } from '../labels.js'
import { Card, useToast } from '../ui.jsx'
import hero from '../assets/hero.jpg'
import house1 from '../assets/house1.jpg'
import house2 from '../assets/house2.jpg'
import house3 from '../assets/house3.jpg'
import './Home.css'

const pictures = [house1, house2, house3]
// Главная страница
export default function Home() {
  const toast = useToast()
  const [result, setResult] = useState(null)

  useEffect(() => { api.homes({ page: 1, pageSize: 3 }).then(setResult).catch((e) => toast(e.message, true)) }, [])

  return (
    <div className="home">
      <section className="hero" style={{ backgroundImage: `url(${hero})` }}>
        <h1>Создайте дом своей мечты <br />с помощью <span>AI технологий</span></h1>
        <p>Планируйте, проектируйте и смотрите свой будущий дом в 3D.</p>
        <div className="row">
          <Link to="/homes/new" className="button">Начать проект →</Link>
          <Link to="/catalog" className="button ghost">Смотреть каталог</Link>
        </div>
      </section>

      <div className="home-row">
        <Card title="Мои проекты" extra={<Link to="/projects">Все проекты →</Link>}>
          {result?.data.length === 0 && <p className="muted">Проектов пока нет. Нажмите «Начать проект».</p>}
          <div className="projects">
            {result?.data.map((home, i) => (
              <Link key={home.id} to={`/homes/${home.id}`} className="project">
                <img src={pictures[i]} alt="" />
                <b>{home.name}</b>
                <small>{homeKinds[home.kind]}</small>
                <small>{home.areaM2} м²</small>
                <small>{new Date(home.createdAt).toLocaleDateString('ru-RU')}</small>
              </Link>
            ))}
          </div>
        </Card>
        <div className="stack">
          <Card title="Статистика">
            <div className="count">{result?.totalRecords ?? '…'}</div>
            <p className="muted count-text">Проектов</p>
          </Card>
          {result?.data.length === 0 && (
            <Card className="empty-small">
              <Icon name="plan" />
              <b>У вас пока нет проектов</b>
              <p className="muted">Здесь появятся ваши проекты.</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
