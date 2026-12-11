import { imageIndices, type ImageIndex } from './session'

// The source sheets use this fixed order: top left, top right, bottom left, bottom right.
const models = ['Midjourney V9', 'Nano Banana 3', 'GPT Image 2.6 Sunburst', 'Seedream 5.5'] as const

interface Results {
  app: HTMLElement
  rounds: { title: string | null; images: string[] }[]
  votes: ImageIndex[]
  asset: (file: string) => string
  roundNumber: (index: number) => string
  restart: () => void
  focus: boolean
}

export function showResults({ app, rounds, votes, asset, roundNumber, restart, focus }: Results): void {
  const counts = [0, 0, 0, 0]
  for (const vote of votes) counts[vote]++
  const ranking = [...imageIndices].sort((a, b) => counts[b] - counts[a])
  const highest = counts[ranking[0]]
  const winners = ranking.filter((index) => counts[index] === highest)
  const leader = winners.length === 1 ? models[winners[0]] : 'A tie for first'
  const winnerCopy = winners.length === 1
    ? `You picked it in ${highest} of ${votes.length} rounds.`
    : `${new Intl.ListFormat('en').format(winners.map((index) => models[index]))} each received ${highest} ${highest === 1 ? 'vote' : 'votes'}.`
  const percent = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 })

  app.className = 'shell results'
  app.innerHTML = `
    <div class="results-intro">
      <span class="eyebrow"><span class="completion-icon" aria-hidden="true"></span> ${votes.length} rounds complete</span>
      <h1 id="results-heading" tabindex="-1">Your <em>results.</em></h1>
      <p class="intro-copy">See how your votes were split across the four models.</p>
      <button class="secondary-button" type="button" id="restart">Play again</button>
    </div>
    <section class="ranking" aria-labelledby="ranking-heading">
      <div class="ranking-header">
        <h2 id="ranking-heading">Model breakdown</h2>
        <span>${votes.length} votes</span>
      </div>
      <div class="winner">
        <p>${winners.length === 1 ? 'Your favorite model' : 'Top result'}</p>
        <h3>${leader}</h3>
        <p>${winnerCopy}</p>
      </div>
      <ol class="ranking-list">
        ${ranking.map((index) => {
          const share = counts[index] / votes.length
          const leading = counts[index] === highest
          return `
            <li class="model-result${leading ? ' model-result-leading' : ''}">
              <div><span class="model-name">${models[index]}</span><span class="model-count">${counts[index]} ${counts[index] === 1 ? 'vote' : 'votes'} <strong>${percent.format(share)}</strong></span></div>
              <div class="model-track" aria-hidden="true"><span style="width: ${share * 100}%"></span></div>
            </li>
          `
        }).join('')}
      </ol>
    </section>
    <section class="picks" aria-labelledby="picks-heading">
      <h2 id="picks-heading">Your picks by round</h2>
      <ol class="picks-list">
        ${votes.map((index, round) => `
          <li>
            <img src="${asset(rounds[round].images[index])}" alt="" loading="lazy" width="58" height="68" />
            <div>
              <span class="pick-round">Round ${roundNumber(round)}${rounds[round].title ? ` · ${rounds[round].title}` : ''}</span>
              <strong>${models[index]}</strong>
            </div>
          </li>
        `).join('')}
      </ol>
    </section>
  `
  app.querySelector('#restart')!.addEventListener('click', restart)
  if (focus) {
    window.scrollTo({ top: 0 })
    app.querySelector<HTMLElement>('#results-heading')!.focus({ preventScroll: true })
  }
}
