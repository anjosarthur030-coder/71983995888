import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

type Plan = {
  id: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  yearlyPrice: number;
  seats: string;
  highlighted: boolean;
  features: string[];
};

type Billing = "monthly" | "yearly";

type PlansState =
  | { status: "loading"; plans: Plan[] }
  | { status: "ready"; plans: Plan[] }
  | { status: "error"; plans: Plan[] };

type SubmitState = {
  status: "idle" | "sending" | "success" | "error";
  message?: string;
  id?: string;
  fields?: Record<string, string>;
};

const NAV_LINKS = [
  { href: "#recursos", label: "Recursos" },
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#planos", label: "Planos" },
  { href: "#perguntas", label: "Perguntas" },
];

const LOGOS = ["nuvem", "VOLTA", "trilha", "Kappa", "margem", "Solaris"];

const FEATURES = [
  {
    icon: "board",
    title: "Quadros do seu jeito",
    text: "Kanban, lista ou calendário. A mesma tarefa aparece em todas as visões sem duplicar trabalho.",
  },
  {
    icon: "bolt",
    title: "Automações simples",
    text: "Regras em linguagem natural: quando o status mudar, avise o responsável e mova o cartão.",
  },
  {
    icon: "chart",
    title: "Relatórios em tempo real",
    text: "Veja capacidade do time, gargalos e previsão de entrega sem montar planilha nenhuma.",
  },
  {
    icon: "chat",
    title: "Conversa no contexto",
    text: "Comentários, menções e decisões ficam presos à tarefa — não se perdem no histórico do chat.",
  },
  {
    icon: "plug",
    title: "Integrações que já existem",
    text: "Slack, GitHub, Google Agenda e webhooks. O Orbe entra no fluxo atual do seu time.",
  },
  {
    icon: "shield",
    title: "Segurança de verdade",
    text: "Permissões por projeto, registro de auditoria e backups diários criptografados.",
  },
] as const;

const STEPS = [
  {
    title: "Traga o time e os projetos",
    text: "Crie o espaço do time em menos de um minuto e convide as pessoas por e-mail ou link.",
  },
  {
    title: "Organize em quadros",
    text: "Importe tarefas de uma planilha ou comece do zero com modelos prontos de sprint e campanha.",
  },
  {
    title: "Acompanhe sem cobrar",
    text: "Painéis mostram o que está travado e quem está sobrecarregado antes do prazo apertar.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Trocamos três ferramentas por uma. O time de produto finalmente enxerga a mesma verdade que o time de operações.",
    name: "Marina Alves",
    role: "Head de Produto · Solaris",
    initials: "MA",
  },
  {
    quote:
      "A previsão de entrega acertou quatro sprints seguidos. Passamos a planejar com dado, não com sensação.",
    name: "Diego Prado",
    role: "Tech Lead · VOLTA",
    initials: "DP",
  },
  {
    quote:
      "Configuramos em uma tarde e ninguém precisou de treinamento. Isso, para mim, é o teste definitivo.",
    name: "Camila Nunes",
    role: "COO · margem",
    initials: "CN",
  },
];

const FAQS = [
  {
    question: "Preciso de cartão para testar?",
    answer:
      "Não. O teste de 14 dias libera todos os recursos do plano Time sem cartão de crédito. Ao final, você escolhe continuar ou simplesmente para de usar.",
  },
  {
    question: "Consigo migrar minhas tarefas de outra ferramenta?",
    answer:
      "Sim. Importamos CSV, Trello, Asana e Jira mantendo responsáveis, prazos e comentários. A migração é acompanhada por uma pessoa do nosso time nos planos Time e Escala.",
  },
  {
    question: "Como funciona a cobrança por pessoa?",
    answer:
      "Você paga apenas por quem tem acesso ativo no mês. Convidados com permissão de leitura e clientes que só acompanham um projeto não entram na conta.",
  },
  {
    question: "Meus dados ficam no Brasil?",
    answer:
      "Os dados são hospedados em região brasileira, com backups redundantes e criptografia em repouso. Clientes do plano Escala podem solicitar retenção dedicada.",
  },
  {
    question: "Dá para cancelar quando quiser?",
    answer:
      "Sim, o cancelamento é feito no próprio painel, sem ligação e sem multa. Você continua com acesso até o fim do período já pago e pode exportar tudo em CSV.",
  },
];

const ICONS: Record<string, ReactNode> = {
  board: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="5.5" height="16" rx="1.6" />
      <rect x="10.2" y="4" width="5.5" height="10" rx="1.6" />
      <rect x="17.4" y="4" width="3.6" height="13" rx="1.6" />
    </svg>
  ),
  bolt: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13.5 2.5 5 13.5h5.5L10 21.5 19 10h-5.7z" />
    </svg>
  ),
  chart: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 19.5V4.5M4 19.5h16" />
      <path d="M8 15.5l3.5-4.5 3 2.5L20 7" />
    </svg>
  ),
  chat: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.5 12.4c0 3.9-3.8 7-8.5 7-1 0-2-.1-2.9-.4L4 21l1.3-3.6C4 16 3.5 14.3 3.5 12.4c0-3.9 3.8-7 8.5-7s8.5 3.1 8.5 7z" />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" />
    </svg>
  ),
  plug: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9.5 14.5 5 19M14 4l6 6M12.5 6.5l5 5-2.2 2.2a3.5 3.5 0 0 1-5 0l-2.5-2.5a3.5 3.5 0 0 1 0-5z" />
      <path d="M4.5 15.5 8.5 19.5" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3l7 3v5.5c0 4.3-2.9 7.9-7 9.5-4.1-1.6-7-5.2-7-9.5V6z" />
      <path d="M8.8 12.2l2.2 2.2 4.2-4.4" />
    </svg>
  ),
  sun: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" />
    </svg>
  ),
  moon: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 12.5l4.5 4.5L19.5 6.5" />
    </svg>
  ),
  arrow: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  ),
  menu: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  ),
};

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const KANBAN = [
  {
    title: "A fazer",
    tone: "violet",
    cards: [
      { title: "Onboarding do cliente Aurora", tag: "Produto", owner: "AN", meta: "12 nov" },
      { title: "Revisar proposta comercial", tag: "Vendas", owner: "LP", meta: "14 nov" },
    ],
  },
  {
    title: "Em andamento",
    tone: "mint",
    cards: [
      { title: "Redesign do painel de métricas", tag: "Design", owner: "CN", meta: "60%" },
      { title: "Migrar importação em CSV", tag: "Engenharia", owner: "DP", meta: "30%" },
    ],
  },
  {
    title: "Concluído",
    tone: "pink",
    cards: [
      { title: "Sprint 18 entregue", tag: "Produto", owner: "MA", meta: "feito" },
      { title: "Integração com Slack", tag: "Engenharia", owner: "DP", meta: "feito" },
    ],
  },
];

function useTheme() {
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "dark";
    const stored = window.localStorage.getItem("orbe-theme");
    if (stored === "light" || stored === "dark") return stored;
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("orbe-theme", theme);
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }, []);

  return { theme, toggle };
}

function useReveal(dependency: unknown) {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (elements.length === 0) return;

    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [dependency]);
}

function App() {
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [billing, setBilling] = useState<Billing>("monthly");
  const [plansState, setPlansState] = useState<PlansState>({ status: "loading", plans: [] });
  const [submit, setSubmit] = useState<SubmitState>({ status: "idle" });
  const formRef = useRef<HTMLFormElement>(null);

  useReveal(plansState.status);

  const loadPlans = useCallback(() => {
    setPlansState({ status: "loading", plans: [] });
    fetch("/api/plans")
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<{ plans: Plan[] }>;
      })
      .then((data) => setPlansState({ status: "ready", plans: data.plans }))
      .catch(() => setPlansState({ status: "error", plans: [] }));
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, [menuOpen]);

  const plans = plansState.plans;
  const annualSaving = useMemo(() => {
    const plan = plans.find((item) => item.highlighted) ?? plans[0];
    if (!plan) return 0;
    return Math.round((1 - plan.yearlyPrice / plan.monthlyPrice) * 100);
  }, [plans]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    setSubmit({ status: "sending" });

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          message: data.get("message"),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        message?: string;
        id?: string;
        fields?: Record<string, string>;
      };

      if (!response.ok) {
        setSubmit({
          status: "error",
          message: body.message ?? "Não foi possível enviar agora. Tente novamente.",
          fields: body.fields,
        });
        return;
      }

      setSubmit({
        status: "success",
        message: body.message ?? "Mensagem enviada com sucesso.",
        id: body.id,
      });
      form.reset();
    } catch {
      setSubmit({
        status: "error",
        message: "Falha de conexão. Verifique sua internet e tente novamente.",
      });
    }
  }

  return (
    <div className="page">
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="Orbe — início">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32">
                <circle cx="16" cy="16" r="5.6" />
                <ellipse cx="16" cy="16" rx="12.5" ry="5.4" transform="rotate(-25 16 16)" />
              </svg>
            </span>
            <span className="brand-name">orbe</span>
          </a>

          <nav id="menu-principal" className={`nav${menuOpen ? " is-open" : ""}`} aria-label="Navegação principal">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                {link.label}
              </a>
            ))}
            <a className="btn btn-primary nav-cta" href="#contato" onClick={() => setMenuOpen(false)}>
              Começar grátis
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggle}
              aria-label={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
              title={theme === "dark" ? "Tema claro" : "Tema escuro"}
            >
              {theme === "dark" ? ICONS.sun : ICONS.moon}
            </button>
            <button
              type="button"
              className="icon-btn menu-btn"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="menu-principal"
              aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            >
              {menuOpen ? ICONS.close : ICONS.menu}
            </button>
          </div>
        </div>
      </header>

      <main id="conteudo">
        <section className="hero" id="top">
          <div className="hero-glow" aria-hidden="true" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <span className="pill">
                <span className="pill-dot" aria-hidden="true" />
                Novo · automações sem código no Orbe 2.0
              </span>
              <h1>
                Projetos, pessoas e prazos <span className="gradient-text">na mesma órbita</span>.
              </h1>
              <p className="lead">
                O Orbe reúne quadros, automações e relatórios em um só lugar para equipes pequenas que
                precisam entregar sem virar noite. Menos reunião de status, mais trabalho entregue.
              </p>
              <div className="hero-actions">
                <a className="btn btn-primary btn-lg" href="#contato">
                  Começar grátis
                  {ICONS.arrow}
                </a>
                <a className="btn btn-ghost btn-lg" href="#recursos">
                  Ver recursos
                </a>
              </div>
              <dl className="hero-stats">
                <div>
                  <dt>Equipes ativas</dt>
                  <dd>12 mil</dd>
                </div>
                <div>
                  <dt>Tarefas entregues</dt>
                  <dd>1,4 mi</dd>
                </div>
                <div>
                  <dt>Disponibilidade</dt>
                  <dd>99,98%</dd>
                </div>
              </dl>
            </div>

            <div className="hero-visual" data-reveal>
              <div className="mockup">
                <div className="mockup-bar">
                  <span className="dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="mockup-title">Sprint 19 · Produto</span>
                  <span className="mockup-chip">7 pessoas</span>
                </div>
                <div className="kanban">
                  {KANBAN.map((column) => (
                    <div className="kanban-col" key={column.title}>
                      <div className="kanban-head">
                        <span className={`dot dot-${column.tone}`} aria-hidden="true" />
                        {column.title}
                      </div>
                      {column.cards.map((card) => (
                        <article className="kanban-card" key={card.title}>
                          <span className={`tag tag-${column.tone}`}>{card.tag}</span>
                          <p>{card.title}</p>
                          <div className="kanban-foot">
                            <span className={`avatar avatar-${column.tone}`} aria-hidden="true">
                              {card.owner}
                            </span>
                            <span>{card.meta}</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  ))}
                </div>
                <div className="mockup-toast">
                  <span aria-hidden="true">✓</span> Sprint entregue 4 dias antes
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="logos" aria-label="Times que usam o Orbe">
          <div className="container">
            <p className="logos-title">Times de produto, design e operações já orbitam por aqui</p>
            <ul className="logo-row">
              {LOGOS.map((logo) => (
                <li key={logo}>{logo}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section" id="recursos">
          <div className="container">
            <div className="section-head" data-reveal>
              <span className="eyebrow">Recursos</span>
              <h2>Tudo que o time precisa, sem o peso de um ERP</h2>
              <p>
                Cada recurso existe porque um time real pediu. Nada de módulo que ninguém abre e todo
                mundo paga.
              </p>
            </div>
            <div className="feature-grid">
              {FEATURES.map((feature) => (
                <article className="feature-card" key={feature.title} data-reveal>
                  <span className="feature-icon">{ICONS[feature.icon]}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section-alt" id="como-funciona">
          <div className="container">
            <div className="section-head" data-reveal>
              <span className="eyebrow">Como funciona</span>
              <h2>Do caos ao plano em três passos</h2>
              <p>Sem consultoria, sem implantação de seis meses. O primeiro quadro fica pronto hoje.</p>
            </div>
            <ol className="steps">
              {STEPS.map((step, index) => (
                <li className="step" key={step.title} data-reveal>
                  <span className="step-number">{String(index + 1).padStart(2, "0")}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section" id="planos">
          <div className="container">
            <div className="section-head" data-reveal>
              <span className="eyebrow">Planos</span>
              <h2>Preço que cabe no orçamento do time</h2>
              <p>14 dias grátis em qualquer plano. Sem cartão, sem letra miúda, sem fidelidade.</p>
            </div>

            <div className="billing-toggle" role="group" aria-label="Periodicidade da cobrança">
              <button
                type="button"
                className={billing === "monthly" ? "is-active" : ""}
                aria-pressed={billing === "monthly"}
                onClick={() => setBilling("monthly")}
              >
                Mensal
              </button>
              <button
                type="button"
                className={billing === "yearly" ? "is-active" : ""}
                aria-pressed={billing === "yearly"}
                onClick={() => setBilling("yearly")}
              >
                Anual
                {annualSaving > 0 && <span className="billing-badge">-{annualSaving}%</span>}
              </button>
            </div>

            {plansState.status === "loading" && (
              <p className="plans-feedback" role="status">
                Carregando planos…
              </p>
            )}

            {plansState.status === "error" && (
              <div className="plans-feedback" role="alert">
                <p>Não foi possível carregar os planos agora.</p>
                <button type="button" className="btn btn-ghost" onClick={loadPlans}>
                  Tentar novamente
                </button>
              </div>
            )}

            {plansState.status === "ready" && (
              <div className="plan-grid">
                {plans.map((plan) => {
                  const price = billing === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
                  return (
                    <article
                      className={`plan${plan.highlighted ? " is-featured" : ""}`}
                      key={plan.id}
                      data-reveal
                    >
                      {plan.highlighted && <span className="plan-flag">Mais escolhido</span>}
                      <h3>{plan.name}</h3>
                      <p className="plan-tagline">{plan.tagline}</p>
                      <p className="plan-price">
                        <span>{currency.format(price)}</span>
                        <small>/mês</small>
                      </p>
                      <p className="plan-billing">
                        {billing === "monthly"
                          ? "Cobrança mensal, cancele quando quiser."
                          : `Cobrado ${currency.format(price * 12)} por ano.`}
                      </p>
                      <p className="plan-seats">{plan.seats}</p>
                      <ul className="plan-features">
                        {plan.features.map((feature) => (
                          <li key={feature}>
                            {ICONS.check}
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <a className={`btn ${plan.highlighted ? "btn-primary" : "btn-ghost"} btn-block`} href="#contato">
                        {plan.highlighted ? "Testar 14 dias grátis" : "Falar com vendas"}
                      </a>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="section section-alt" id="depoimentos">
          <div className="container">
            <div className="section-head" data-reveal>
              <span className="eyebrow">Depoimentos</span>
              <h2>Quem usa não volta para planilha</h2>
            </div>
            <div className="quote-grid">
              {TESTIMONIALS.map((item) => (
                <figure className="quote" key={item.name} data-reveal>
                  <blockquote>“{item.quote}”</blockquote>
                  <figcaption>
                    <span className="avatar avatar-violet" aria-hidden="true">
                      {item.initials}
                    </span>
                    <span>
                      <strong>{item.name}</strong>
                      <small>{item.role}</small>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="perguntas">
          <div className="container narrow">
            <div className="section-head" data-reveal>
              <span className="eyebrow">Perguntas</span>
              <h2>Dúvidas que aparecem antes de assinar</h2>
            </div>
            <div className="faq">
              {FAQS.map((item) => (
                <details key={item.question} data-reveal>
                  <summary>
                    {item.question}
                    <span className="faq-icon" aria-hidden="true" />
                  </summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="section contact-section" id="contato">
          <div className="container contact-grid">
            <div className="contact-copy" data-reveal>
              <span className="eyebrow">Contato</span>
              <h2>Vamos colocar seu time em órbita</h2>
              <p>
                Conte como o time trabalha hoje e o que está travando as entregas. Respondemos com um
                plano de uso — não com um script de vendas.
              </p>
              <ul className="contact-list">
                <li>
                  <span aria-hidden="true">✦</span> Resposta em até 1 dia útil
                </li>
                <li>
                  <span aria-hidden="true">✦</span> Migração de dados incluída
                </li>
                <li>
                  <span aria-hidden="true">✦</span> 14 dias grátis, sem cartão
                </li>
              </ul>
            </div>

            <form className="contact-form" ref={formRef} onSubmit={handleSubmit} noValidate={false} data-reveal>
              <div className="field">
                <label htmlFor="name">Nome</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Como podemos te chamar?"
                  required
                  minLength={2}
                  maxLength={80}
                  aria-describedby={submit.fields?.name ? "erro-name" : undefined}
                  aria-invalid={submit.fields?.name ? true : undefined}
                />
                {submit.fields?.name && (
                  <span className="field-error" id="erro-name">
                    {submit.fields.name}
                  </span>
                )}
              </div>

              <div className="field">
                <label htmlFor="email">E-mail</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@empresa.com"
                  required
                  maxLength={160}
                  aria-describedby={submit.fields?.email ? "erro-email" : undefined}
                  aria-invalid={submit.fields?.email ? true : undefined}
                />
                {submit.fields?.email && (
                  <span className="field-error" id="erro-email">
                    {submit.fields.email}
                  </span>
                )}
              </div>

              <div className="field">
                <label htmlFor="message">Como podemos ajudar?</label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  placeholder="Tamanho do time, ferramenta atual, maior desafio…"
                  required
                  minLength={10}
                  maxLength={2000}
                  aria-describedby={submit.fields?.message ? "erro-message" : undefined}
                  aria-invalid={submit.fields?.message ? true : undefined}
                />
                {submit.fields?.message && (
                  <span className="field-error" id="erro-message">
                    {submit.fields.message}
                  </span>
                )}
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={submit.status === "sending"}>
                {submit.status === "sending" ? "Enviando…" : "Enviar mensagem"}
              </button>

              <p className="form-note">Ao enviar você concorda em receber um contato sobre o Orbe.</p>

              <div className="form-status" role="status" aria-live="polite">
                {submit.status === "success" && (
                  <div className="alert alert-success">
                    <strong>Mensagem enviada.</strong>
                    <span>{submit.message}</span>
                    {submit.id && <code>protocolo {submit.id.slice(0, 8)}</code>}
                  </div>
                )}
                {submit.status === "error" && (
                  <div className="alert alert-error">
                    <strong>Não deu para enviar.</strong>
                    <span>{submit.message}</span>
                  </div>
                )}
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <a className="brand" href="#top" aria-label="Orbe — início">
              <span className="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 32 32">
                  <circle cx="16" cy="16" r="5.6" />
                  <ellipse cx="16" cy="16" rx="12.5" ry="5.4" transform="rotate(-25 16 16)" />
                </svg>
              </span>
              <span className="brand-name">orbe</span>
            </a>
            <p>Gestão de projetos para equipes pequenas que entregam de verdade.</p>
          </div>
          <nav aria-label="Produto">
            <h3>Produto</h3>
            <a href="#recursos">Recursos</a>
            <a href="#planos">Planos</a>
            <a href="#como-funciona">Como funciona</a>
          </nav>
          <nav aria-label="Empresa">
            <h3>Empresa</h3>
            <a href="#depoimentos">Depoimentos</a>
            <a href="#perguntas">Perguntas</a>
            <a href="#contato">Contato</a>
          </nav>
          <nav aria-label="Legal">
            <h3>Legal</h3>
            <a href="#contato">Privacidade</a>
            <a href="#contato">Termos de uso</a>
            <a href="#contato">Segurança</a>
          </nav>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} Orbe. Feito no Brasil.</span>
          <span className="footer-status">
            <i aria-hidden="true" /> Todos os sistemas operacionais
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
