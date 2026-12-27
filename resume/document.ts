import { displayName, education, jobs, lead, links, place, records, samples, tools } from '../src/profile.ts'

type Language = 'ru' | 'en'
const englishJobs = [
  ['Fullstack Developer', 'I build web apps, games and online stores from architecture through production. I optimize rendering and loading, maintain servers, review code and conduct technical interviews.'],
  ['Frontend Developer', 'I built Telegram Mini Apps, an online store and a map for touchscreen tables. I introduced reusable form components with validation and helped two developers join the team.'],
  ['Junior Frontend Developer', 'I built websites and a UI library and worked with a designer to establish a design handoff process.'],
  ['Frontend Intern', 'I studied React, TypeScript and Redux.'],
]
const englishWork = [
  ['From mockups to a component library', 'At Sebbia, I built a UI library and worked with a designer on handoff. At Pushkeen, I introduced React Hook Form and Zod for admin panels so the team could reuse forms and validation across projects.'],
  ['A game for thousands of players', 'Our team developed a corporate game played by thousands of people. I also worked on educational Telegram Mini Apps and an interactive map for touchscreen tables.'],
  ['From code to launch', 'I set up Docker packaging and automated deployments. I deploy projects to virtual servers, configure domains, SSL and monitoring, and use logs to diagnose and resolve incidents.'],
]

function escape(value:string){
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}

// Render once at build time. The public document has no client bundle.
export function renderResume(language:Language,css:string){
  const ru=language==='ru'
  const t=(original:string,translation:string)=>escape(ru?original:translation)
  const summary=t(lead,'Fullstack developer focused on frontend work, with around four years of experience.')
  const section=(number:string,title:string)=>`<h2><span aria-hidden="true">${number}</span>${title}</h2>`
  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#111916">
  <title>${escape(displayName)} · ${t('Резюме · Fullstack-разработчик','Résumé · Fullstack Developer')}</title>
  <meta name="description" content="${summary}">
  <link rel="icon" type="image/svg+xml" href="/mark.svg">
  <link rel="alternate" hreflang="ru" href="/resume/">
  <link rel="alternate" hreflang="en" href="/resume/en/">
  <style>${css}</style>
</head>
<body>
  <nav aria-label="${t('Навигация','Navigation')}">
    <a class="game" href="/"><img src="/mark.svg" width="43" height="25" alt="">${t('В игру','Play')}<span aria-hidden="true">↗</span></a>
    <div class="languages">
      <a href="/resume/" lang="ru" hreflang="ru"${ru?' aria-current="page"':''}>RU</a>
      <a href="/resume/en/" lang="en" hreflang="en"${ru?'':' aria-current="page"'}>EN</a>
    </div>
    <a class="download" href="/resume-${language}.pdf" download>${t('Скачать PDF','Download PDF')} <span aria-hidden="true">↓</span></a>
  </nav>
  <main>
    <header>
      <div class="identity">
        <p class="eyebrow">${t('Карточка инженера','Engineer profile')}<b>/</b> WWWITCH</p>
        <h1>${escape(displayName)}</h1>
        <p class="summary">${summary}</p>
        <p class="place">${t(place,'Saint Petersburg · Remote or hybrid · English B2')}</p>
        <address>${links.map(([name,handle,url])=>`<a href="${escape(url)}"><strong>${escape(name)}</strong> ${escape(handle)} <span aria-hidden="true">↗</span></a>`).join('')}</address>
      </div>
      <figure aria-hidden="true">
        <div class="scan"></div>
        <figcaption>FLORA-81 <span>${t('Опознан','ID match')}</span></figcaption>
      </figure>
    </header>
    <div class="columns">
      <div>
        <section>
          ${section('01',t('Опыт работы','Experience'))}
          ${jobs.map(([date,company,role,description],i)=>`
          <article>
            <div class="row"><h3>${escape(company)} <small>${t(role,englishJobs[i][0])}</small></h3>
            <span class="date">${t(date,date.replace('сейчас','present'))}</span></div>
            <p>${t(description,englishJobs[i][1])}</p>
          </article>`).join('')}
        </section>
        <section>
          ${section('02',t('Избранные задачи','Selected work'))}
          ${records.map(({heading,text},i)=>`
          <article>
            <h3>${t(heading,englishWork[i][0])}</h3>
            <p>${t(text,englishWork[i][1])}</p>
          </article>`).join('')}
        </section>
      </div>
      <aside>
        <section>
          ${section('03',t('Инструменты','Tools'))}
          ${tools.map((list,i)=>`<article><h3>${i?'Backend &amp; DevOps':'Frontend'}</h3><p>${escape(list)}</p></article>`).join('')}
        </section>
        <section>
          ${section('04',t('Проекты','Projects'))}
          ${samples.map(([name,en,url])=>`<a href="${escape(url)}">${t(name,en)} <span aria-hidden="true">↗</span></a>`).join('')}
        </section>
        <section>
          ${section('05',t('Образование','Education'))}
          <p>${t(education,'Psychology · University at the EurAsEC Interparliamentary Assembly, 2024')}</p>
        </section>
      </aside>
    </div>
  </main>
</body>
</html>`
}
