import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import './style.css'
import rounds from './rounds.generated.json'
import { readSession, saveSession, startSession, type ImageIndex } from './session'

const app = document.querySelector<HTMLElement>('#app')!
const help = document.querySelector<HTMLDialogElement>('#help')!
const total = rounds.length
const deck = rounds.map((round) => round.images.join(',')).join(';')
const letters = ['A', 'B', 'C', 'D']
let session = readSession(deck, total)
let selection: ImageIndex | undefined

const roundNumber = (index: number) => String(index + 1).padStart(2, '0')
const asset = (file: string) => import.meta.env.BASE_URL + 'ballot/' + file

document.querySelector('#open-help')!.addEventListener('click', () => help.showModal())
help.addEventListener('click', (event) => {
  if (event.target === help) help.close()
})

function renderBallot(advance = false): void {
  const current = session.votes.length
  const round = rounds[current]
  const order = session.orders[current]
  const number = roundNumber(current)

  app.className = 'shell ballot'
  app.innerHTML = `
    <section class="introduction" aria-labelledby="ballot-heading">
      <span class="eyebrow"><span class="blind-icon" aria-hidden="true"></span> Blind voting</span>
      <h1 id="ballot-heading">Pick your<br /> <em>favorite.</em></h1>
      <p class="intro-copy">Four images from the same prompt. Choose the one you like most.</p>
      <div class="progress-card">
        <div class="progress-top">
          <span>Your progress</span>
          <span class="progress-count"><strong>${number}</strong><span> / ${total}</span></span>
        </div>
        <div class="progress-track" role="progressbar" aria-label="Votes recorded"
          aria-valuenow="${current}" aria-valuemin="0" aria-valuemax="${total}">
          ${rounds.map((_, index) => `<span class="${index < current ? 'done' : index === current ? 'current' : ''}"></span>`).join('')}
        </div>
        <p>${current} of ${total} votes recorded</p>
      </div>
    </section>

    <section class="gallery" aria-labelledby="round-heading">
      <h2 class="round-heading" id="round-heading" tabindex="-1">
        <span class="round-number">Round ${number}</span>
        ${round.title ? `<span class="round-title">${round.title}</span>` : ''}
      </h2>
      <div class="image-grid" role="radiogroup" aria-labelledby="round-heading">
        ${order.map((index, position) => `
          <label class="image-choice" style="--image-ratio: ${round.width} / ${round.height}">
            <input type="radio" name="favorite" value="${position}" aria-label="Image ${letters[position]}" />
            <img src="${asset(round.images[index])}" width="${round.width}" height="${round.height}" alt="" />
            <span class="image-letter" aria-hidden="true">${letters[position]}</span>
            <span class="image-radio" aria-hidden="true"></span>
          </label>
        `).join('')}
      </div>
    </section>

    <div class="vote-actions">
      <button class="primary-button vote-button" type="button" disabled>
        ${current === total - 1 ? 'See my results' : 'Confirm vote'}
      </button>
      <p class="reveal-note"><span class="lock-icon" aria-hidden="true"></span> Models are revealed at the end.</p>
      <p class="shortcuts"><kbd>A</kbd><span>–</span><kbd>D</kbd> to choose <span class="shortcut-divider"></span><kbd>Enter</kbd> to confirm</p>
    </div>
  `

  const button = app.querySelector<HTMLButtonElement>('.vote-button')!
  const options = app.querySelectorAll<HTMLInputElement>('.image-choice input')
  options.forEach((input, position) => {
    input.addEventListener('change', () => {
      selection = order[position]
      button.disabled = false
    })
  })
  button.addEventListener('click', confirmVote)
  if (advance) {
    const heading = app.querySelector<HTMLElement>('#round-heading')!
    heading.focus({ preventScroll: true })
    const galleryTop = heading.getBoundingClientRect().top
    const compact = window.matchMedia('(max-width: 800px)').matches
    if ((compact && (galleryTop < 0 || galleryTop > 160)) || (!compact && galleryTop < 0)) {
      heading.scrollIntoView({ block: 'start' })
    }
  }
}

function confirmVote(): void {
  if (selection === undefined || session.votes.length >= total) return
  session.votes.push(selection)
  selection = undefined
  saveSession(session)
  if (session.votes.length < total) renderBallot(true)
  else void renderResults(true)
}

async function renderResults(focus = false): Promise<void> {
  const { showResults } = await import('./results')
  showResults({ app, rounds, votes: session.votes, asset, roundNumber, restart, focus })
}

function restart(): void {
  session = startSession(deck, total)
  selection = undefined
  renderBallot()
  const heading = app.querySelector<HTMLElement>('#ballot-heading')!
  heading.tabIndex = -1
  heading.focus({ preventScroll: true })
  window.scrollTo({ top: 0 })
}

document.addEventListener('keydown', (event) => {
  if (help.open || session.votes.length === total || event.altKey || event.ctrlKey
    || event.metaKey || event.repeat) return

  const key = event.key.toUpperCase()
  const position = letters.indexOf(key)
  if (position !== -1) {
    const input = app.querySelectorAll<HTMLInputElement>('.image-choice input')[position]
    if (!input) return
    event.preventDefault()
    input.click()
    input.focus({ preventScroll: true })
  } else if (key === 'ENTER' && selection !== undefined
    && !(event.target instanceof HTMLButtonElement)) {
    event.preventDefault()
    confirmVote()
  }
})

if (session.votes.length === total) void renderResults()
else renderBallot()
