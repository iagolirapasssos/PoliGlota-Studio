import { getState, LANG_META, getLangProgress } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

const ROADMAP_STAGES = [
  {
    id: 'a1',
    title: 'Etapa 1: Base e Sobrevivência',
    level: 'A1 · Iniciante',
    desc: 'Domine cumprimentos, apresentação pessoal e situações essenciais do dia a dia para perder o medo inicial.',
    icon: 'flag',
    color: 'emerald',
    unitNums: [1, 2],
    goal: 'Apresentar-se, pedir café/comida e fazer perguntas básicas sem travar.'
  },
  {
    id: 'a2',
    title: 'Etapa 2: Vida Real e Viagens',
    level: 'A2 · Básico Prático',
    desc: 'Ganhe autonomia para se deslocar, perguntar direções, lidar com aeroporto, compras e preços.',
    icon: 'flight_takeoff',
    color: 'sky',
    unitNums: [3, 4],
    goal: 'Viajar, comprar e resolver imprevistos simples com segurança.'
  },
  {
    id: 'b1',
    title: 'Etapa 3: Trabalho e Situações Reais',
    level: 'B1 · Intermediário',
    desc: 'Comunique-se em reuniões, consultas médicas, estudos e conversas sobre tecnologia e rotina.',
    icon: 'work',
    color: 'indigo',
    unitNums: [5, 6, 7],
    goal: 'Participar de conversas de trabalho, explicar problemas e pedir ajuda.'
  },
  {
    id: 'b2',
    title: 'Etapa 4: Autonomia e Fluência Natural',
    level: 'B2–C1 · Avançado',
    desc: 'Defenda opiniões, negocie termos, conte histórias e use expressões idiomáticas naturais.',
    icon: 'workspace_premium',
    color: 'violet',
    unitNums: [8, 9, 10],
    goal: 'Conversar sobre qualquer tema cotidiano com naturalidade e ritmo próprio.'
  },
  {
    id: 'c1',
    title: 'Etapa 5: Contrações, Fala Rápida e Espontaneidade',
    level: 'C1 · Fala Real Atual',
    desc: 'Entenda abreviações modernas, contrações do dia a dia e reaja instantaneamente em conversas aceleradas.',
    icon: 'bolt',
    color: 'rose',
    unitNums: [11, 12],
    goal: 'Acompanhar diálogos rápidos atuais e responder com naturalidade.'
  },
  {
    id: 'c2',
    title: 'Etapa 6: Escrita Avançada e Argumentação',
    level: 'C1–C2 · Domínio Escrito',
    desc: 'Produza e-mails formais, relatórios, ensaios coesos e argumentos sólidos usando o banco de milhares de itens do Laboratório.',
    icon: 'edit_note',
    color: 'amber',
    unitNums: [13, 14],
    goal: 'Escrever com precisão formal, coesão e variedade lexical no idioma alvo.'
  }
];

export const CONFIDENCE_STEPS = [
  {
    id: 'shadowing',
    title: 'Shadowing diário (10 min)',
    desc: 'Escolha um diálogo na Biblioteca, clique em Ouvir (depois Ler devagar se precisar) e repita junto com o áudio imitando ritmo e entonação.',
    icon: 'record_voice_over',
    actionLabel: 'Abrir Diálogos',
    routeSuffix: 'dialogues'
  },
  {
    id: 'voice_sim',
    title: 'Simulador de Conversa por Voz',
    desc: 'Pratique nos 10 cenários (mais de 1.200 variações por idioma) usando o microfone gratuito do navegador para treinar pronúncia sem pressão.',
    icon: 'mic',
    actionLabel: 'Conversar Grátis',
    routeSuffix: 'conversation'
  },
  {
    id: 'self_record',
    title: 'Gravar um áudio de 1 minuto por dia',
    desc: 'Fale no gravador do celular sobre como foi seu dia no idioma alvo. Ouça depois e anote apenas 1 expressão para melhorar.',
    icon: 'graphic_eq',
    actionLabel: 'Ver Dicionário',
    routeSuffix: 'dictionary'
  },
  {
    id: 'srs_review',
    title: 'Revisão ativa com Flashcards SRS',
    desc: 'Mantenha 10 a 15 minutos semanais nos flashcards para levar o vocabulário dos 14 módulos da memória curta para a fala automática.',
    icon: 'style',
    actionLabel: 'Abrir Flashcards',
    routeSuffix: 'flashcards'
  },
  {
    id: 'journal',
    title: 'Diário de 5 frases',
    desc: 'Escreva 5 frases reais sobre o que você fez hoje, usando os conectores e expressões dos Módulos 8, 9 e 10.',
    icon: 'edit_note',
    actionLabel: 'Ver Módulo 10',
    routeSuffix: 'm/14/grammar'
  },
  {
    id: 'exchange',
    title: 'Conversa real gratuita (troca de idiomas)',
    desc: 'Converse com pessoas reais sem pagar: use aplicativos gratuitos de intercâmbio (Tandem, HelloTalk), servidores abertos no Discord ou encontros locais.',
    icon: 'groups',
    actionLabel: 'Ver comunidades abaixo',
    routeSuffix: 'roadmap'
  }
];

const FREE_COMMUNITIES = [
  {
    name: 'Tandem',
    type: 'App & Web (Plano gratuito)',
    desc: 'Conecte-se com nativos que querem aprender português enquanto você pratica inglês, chinês, coreano ou francês por texto e áudio.',
    url: 'https://www.tandem.net/',
    icon: 'forum'
  },
  {
    name: 'HelloTalk',
    type: 'App gratuito com correção',
    desc: 'Troque mensagens de voz, participe de salas públicas de conversação e receba correções da comunidade nativa.',
    url: 'https://www.hellotalk.com/',
    icon: 'translate'
  },
  {
    name: 'Discord (Servidores de Idiomas)',
    type: 'Canais de voz gratuitos',
    desc: 'Entre em comunidades como English, Learn Korean, Chinese Learning ou French para praticar em salas de voz abertas por nível.',
    url: 'https://discord.com/',
    icon: 'headset_mic'
  },
  {
    name: 'Tatoeba (Frases Reais)',
    type: 'Open source e gratuito',
    desc: 'Banco colaborativo de milhares de frases com áudio e traduções para reforçar escuta e leitura natural todos os dias.',
    url: 'https://tatoeba.org/',
    icon: 'menu_book'
  }
];

export function renderRoadmap(langId, data) {
  const state = getState();
  const meta = LANG_META[langId];
  const prog = getLangProgress(langId);
  const units = data.units || [];
  const checks = state.roadmapChecks || {};
  const checkedCount = CONFIDENCE_STEPS.filter(s => checks[`${langId}:${s.id}`]).length;
  const confidencePct = Math.round((checkedCount / CONFIDENCE_STEPS.length) * 100);

  return `
    <div class="space-y-6 animate-pop">
      ${renderBreadcrumb([
        { label: 'Dashboard', href: '#/' },
        { label: meta.name, href: `#/${langId}` },
        { label: 'Trilha até a Fluência' }
      ])}

      <!-- Hero -->
      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div class="max-w-2xl">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${meta.softBg} ${meta.textAccent} text-xs font-bold mb-2">
            ${icon('route', 'ms-sm')}
            <span>Trilha guiada · ${meta.name} (${meta.iso})</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Caminho passo a passo até a fluência
          </h1>
          <p class="text-sm text-slate-500 mt-1.5">
            Siga os 14 módulos na ordem recomendada (A1 ao C2 (Fala e Escrita)) e depois execute o plano prático de confiança com conversação gratuita.
          </p>
        </div>

        <div class="grid grid-cols-2 gap-3 shrink-0 min-w-[260px]">
          <div class="bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Módulos</div>
            <div class="text-2xl font-extrabold ${meta.textAccent} mt-0.5">${prog.pct}%</div>
            <div class="text-xs text-slate-500 mt-0.5">${prog.masteredCount}/${prog.total} termos</div>
          </div>
          <div class="bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Pós-módulos</div>
            <div class="text-2xl font-extrabold text-emerald-700 mt-0.5">${confidencePct}%</div>
            <div class="text-xs text-slate-500 mt-0.5">${checkedCount}/${CONFIDENCE_STEPS.length} hábitos</div>
          </div>
        </div>
      </div>

      <!-- 4 Stages Timeline -->
      <section class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            ${icon('timeline', `ms-md ${meta.textAccent}`)}
            <span>1. Ordem recomendada dos 14 módulos</span>
          </h2>
          <a href="#/${langId}/conversation" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${meta.btnBg} transition">
            ${icon('mic', 'ms-sm')}
            <span>Treinar conversa grátis</span>
          </a>
        </div>

        <div class="grid grid-cols-1 gap-4">
          ${ROADMAP_STAGES.map(stage => {
            const stageUnits = units.filter(u => stage.unitNums.includes(u.num));
            const totalItems = stageUnits.reduce((acc, u) => acc + (u.items?.length || 0), 0);
            const doneItems = stageUnits.reduce(
              (acc, u) => acc + (u.items || []).filter(it => state.mastered[it.id]).length,
              0
            );
            const stagePct = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;

            return `
              <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs">
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div class="flex items-start gap-3">
                    <div class="w-11 h-11 rounded-2xl bg-${stage.color}-50 text-${stage.color}-700 flex items-center justify-center shrink-0">
                      ${icon(stage.icon, 'ms-lg')}
                    </div>
                    <div>
                      <div class="flex flex-wrap items-center gap-2">
                        <h3 class="text-base sm:text-lg font-extrabold text-slate-900">${escapeHtml(stage.title)}</h3>
                        <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">${escapeHtml(stage.level)}</span>
                      </div>
                      <p class="text-xs sm:text-sm text-slate-500 mt-0.5">${escapeHtml(stage.desc)}</p>
                    </div>
                  </div>
                  <div class="min-w-[140px] text-left md:text-right">
                    <div class="text-xs font-extrabold ${stagePct === 100 ? 'text-emerald-700' : 'text-slate-700'}">
                      ${stagePct}% concluído (${doneItems}/${totalItems})
                    </div>
                    <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-1.5">
                      <div class="h-full ${stagePct === 100 ? 'bg-emerald-500' : meta.badgeBg} rounded-full transition-all" style="width:${stagePct}%"></div>
                    </div>
                  </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
                  ${stageUnits.map(u => {
                    const uDone = (u.items || []).filter(it => state.mastered[it.id]).length;
                    const uTotal = (u.items || []).length;
                    const uPct = uTotal ? Math.round((uDone / uTotal) * 100) : 0;
                    const complete = uPct === 100 && uTotal > 0;
                    return `
                      <a href="#/${langId}/m/${u.num}/lesson"
                        class="group p-4 rounded-2xl border ${complete ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'} transition flex flex-col justify-between">
                        <div>
                          <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-extrabold text-slate-500">Módulo ${u.num}</span>
                            <span class="inline-flex items-center gap-1 text-[11px] font-bold ${complete ? 'text-emerald-700' : meta.textAccent}">
                              ${complete ? icon('check_circle', 'ms-sm ms-filled') : ''}
                              ${uDone}/${uTotal}
                            </span>
                          </div>
                          <div class="text-sm font-extrabold text-slate-900 mt-1.5 group-hover:${meta.textAccent} transition">
                            ${escapeHtml(u.title)}
                          </div>
                        </div>
                        <div class="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                          <span>${uPct}%</span>
                          <span class="inline-flex items-center gap-0.5 text-slate-700 group-hover:translate-x-0.5 transition">
                            ${complete ? 'Revisar' : uDone > 0 ? 'Continuar' : 'Começar'}
                            ${icon('arrow_forward', 'ms-sm')}
                          </span>
                        </div>
                      </a>
                    `;
                  }).join('')}
                </div>

                <div class="mt-3.5 text-xs text-slate-600 flex items-center gap-1.5">
                  ${icon('verified', `ms-sm text-${stage.color}-600`)}
                  <span><strong>Meta desta etapa:</strong> ${escapeHtml(stage.goal)}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Post-modules Confidence Checklist -->
      <section class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              ${icon('psychology', 'ms-md text-emerald-600')}
              <span>2. Depois dos 14 módulos: como ganhar confiança real</span>
            </h2>
            <p class="text-xs sm:text-sm text-slate-500 mt-1">
              Marque os hábitos abaixo à medida que você os pratica. Seu checklist fica salvo automaticamente no navegador.
            </p>
          </div>
          <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold shrink-0">
            ${icon('task_alt', 'ms-sm')}
            ${checkedCount}/${CONFIDENCE_STEPS.length} concluídos
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${CONFIDENCE_STEPS.map(step => {
            const key = `${langId}:${step.id}`;
            const checked = !!checks[key];
            return `
              <div class="p-4 rounded-2xl border ${checked ? 'border-emerald-300 bg-emerald-50/50' : 'border-slate-200 bg-slate-50/60'} transition flex items-start gap-3">
                <button type="button" data-roadmap-check="${key}"
                  class="mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                    checked ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300 text-transparent hover:border-emerald-500'
                  }"
                  aria-label="Marcar ${escapeHtml(step.title)}">
                  ${icon('check', 'ms-sm')}
                </button>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-1.5">
                    ${icon(step.icon, 'ms-sm text-slate-500')}
                    <span class="text-sm font-extrabold ${checked ? 'text-emerald-900 line-through opacity-80' : 'text-slate-900'}">
                      ${escapeHtml(step.title)}
                    </span>
                  </div>
                  <p class="text-xs text-slate-600 mt-1 leading-relaxed">${escapeHtml(step.desc)}</p>
                  <div class="mt-2.5">
                    <a href="#/${langId}/${step.routeSuffix}" class="inline-flex items-center gap-1 text-xs font-bold ${meta.textAccent} hover:underline">
                      <span>${escapeHtml(step.actionLabel)}</span>
                      ${icon('arrow_forward', 'ms-sm')}
                    </a>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Free Human Practice Communities -->
      <section class="bg-slate-900 text-white rounded-3xl p-6 shadow-sm space-y-4">
        <div>
          <div class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
            ${icon('public', 'ms-sm')}
            <span>100% Gratuito · Conversação Humana</span>
          </div>
          <h2 class="text-xl font-extrabold">Onde conversar com pessoas reais sem pagar nada</h2>
          <p class="text-xs sm:text-sm text-slate-300 mt-1">
            Além do nosso simulador gratuito por voz no navegador, você pode usar essas comunidades abertas de troca de idiomas (você ajuda com português e pratica o idioma alvo).
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${FREE_COMMUNITIES.map(c => `
            <a href="${c.url}" target="_blank" rel="noopener noreferrer"
              class="p-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 transition flex items-start gap-3">
              <div class="w-10 h-10 rounded-xl bg-white/10 text-emerald-300 flex items-center justify-center shrink-0">
                ${icon(c.icon, 'ms-md')}
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-sm font-extrabold text-white">${escapeHtml(c.name)}</span>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200">${escapeHtml(c.type)}</span>
                </div>
                <p class="text-xs text-slate-300 mt-1 leading-relaxed">${escapeHtml(c.desc)}</p>
              </div>
            </a>
          `).join('')}
        </div>
      </section>
    </div>
  `;
}
