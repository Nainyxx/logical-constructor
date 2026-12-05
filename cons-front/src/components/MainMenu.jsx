import ReferenceGlyph from './ReferenceGlyph'
import { FULL_PALETTE_IDS } from '../entities/elementTypes'
import { LABS, labKey, labLabel } from '../entities/labs'

const AUTHORS = [
  ['Шакиев А.', 'Nainyxx'],
  ['Хабиров М.', 'mart1alis'],
  ['Булатов А.', 'SA1GA1'],
  ['Веселков А.', 'CLEVER1337'],
  ['Плохих О.', 'hih0lp'],
  ['Захаров И.', 'Nahichun'],
  ['Сучков Н.', 'NekitUP'],
  ['Храпутский Н.', 'I2-Fedor-2I'],
]

// Каталог лабораторных и свободный режим. На карточках — значки изучаемых узлов.
export default function MainMenu({ onOpenLab, onOpenFree }) {
  return (
    <div className="menu">
      <header className="menu__header">
        <details className="menu__about">
          <summary>Справка о программе</summary>
          <p><strong>Конструктор логических схем</strong> — тренажёр для лабораторных работ по цифровой логике.</p>
          <p>КНИТУ АССОИ · 2026</p>
          <h2>Авторы</h2>
          <ul className="menu__authors">
            {AUTHORS.map(([name, login]) => (
              <li key={login}>
                {name}{' '}
                <a href={`https://github.com/${login}`} target="_blank" rel="noopener noreferrer"
                  aria-label={`Профиль ${name} на GitHub, ${login}`}>@{login}</a>
              </li>
            ))}
          </ul>
        </details>
        <span className="menu__kicker">Дисциплина «Архитектура ЭВМ» · Раздел «Схемотехника ЭВМ»</span>
        <h1>Лабораторные работы</h1>
        <p>Интерактивные задания для изучения цифровой логики. Собирайте схемы, проверяйте их работу и закрепляйте знания на практике. Для лабораторной №6 откройте вариант, выданный преподавателем.</p>
        <div className="menu__downloads">
          <a className="btn btn--ghost" href="./docs/vse-laby.pdf" download>
            Скачать все лабораторные работы (PDF)
          </a>
          <a className="btn btn--ghost" href="./docs/shablon-otcheta.docx" download>
            Скачать шаблон отчёта (DOCX)
          </a>
          <a className="btn btn--ghost" href="./docs/rukovodstvo-polzovatelya.pdf" download>
            Руководство пользователя
          </a>
        </div>
      </header>

      <section className="menu__grid">
        {LABS.map((lab) => (
          <div
            key={labKey(lab)}
            className="lab-card"
            role="button"
            tabIndex={0}
            onClick={() => onOpenLab(lab)}
            onKeyDown={(e) => e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ') && onOpenLab(lab)}
          >
            <div className="lab-card__icon">
              {lab.reference
                .filter((item) => item.gateId || item.box)
                .slice(0, 3)
                .map((item) => (
                  <ReferenceGlyph key={item.term} item={item} scale={0.6} maxHeight={84} />
                ))}
            </div>
            <div className="lab-card__top-row">
              <span className="lab-card__badge">{labLabel(lab, true)}</span>
              <a
                className="lab-card__download"
                href={`./docs/lab-${labKey(lab)}.pdf`}
                download
                title="Скачать методичку (PDF)"
                onClick={(e) => e.stopPropagation()}
              >
                Методичка
              </a>
            </div>
            <h2>{lab.title}</h2>
            <p>{lab.goal}</p>
            <div className="lab-card__footer">
              <span className="lab-card__cta">Начать →</span>
            </div>
          </div>
        ))}

        <button type="button" className="lab-card lab-card--free" onClick={onOpenFree}>
          <div className="lab-card__icon">
            {['NOT', 'AND', 'OR'].map((id) => (
              <ReferenceGlyph key={id} item={{ gateId: id }} scale={0.6} />
            ))}
          </div>
          <span className="lab-card__badge lab-card__badge--accent">Свободный режим</span>
          <h2>Своя схема</h2>
          <p>
            Полный набор элементов из методичек — от вентилей до триггеров и регистров ({FULL_PALETTE_IDS.length} шт.), без
            заданий и ограничений. Собирайте любые схемы и смотрите их таблицу истинности.
          </p>
          <div className="lab-card__footer">
            <span className="lab-card__cta">Начать →</span>
          </div>
        </button>
      </section>
    </div>
  )
}
