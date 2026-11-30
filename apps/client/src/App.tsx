import { useEffect, useRef, useState, type FormEvent } from 'react';

type Taste = {
  id: number;
  title: string;
  value: string;
  isMandatory: boolean;
  isPrivate: boolean;
};

type Card = {
  id: number;
  username: string;
  tastes: Taste[];
};

type Credentials = {
  username: string;
  password: string;
};

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

const tasteLabels: Record<string, string> = {
  cinematicWork: 'Filme favorito',
  televisionWork: 'Série favorita',
  literaryWork: 'Livro favorito',
  comicBook: 'Quadrinho favorito',
  videoGame: 'Jogo favorito',
  playedSport: 'Esporte que pratico',
  watchedSport: 'Esporte que acompanho',
  supporting: 'Time ou equipe',
  musicalGenre: 'Gênero musical',
  musicalArtist: 'Artista favorito',
  instrument: 'Instrumento',
  personality: 'Como me descreveria',
  dreamProfession: 'Profissão dos sonhos',
  food: 'Comida favorita',
  color: 'Cor favorita',
  religion: 'Religião ou crença',
  politicalIdeology: 'Visão política',
  dreamCountry: 'País dos sonhos',
  birthdate: 'Data de nascimento',
  number: 'Número especial',
  realCountry: 'Meu país',
  name: 'Meu nome',
};

const tasteGroups = [
  {
    title: 'Histórias que ficam',
    description: 'Filmes, séries, livros e jogos que fazem parte de você.',
    items: ['cinematicWork', 'televisionWork', 'literaryWork', 'comicBook', 'videoGame'],
  },
  {
    title: 'Som & movimento',
    description: 'O que você ouve, toca e acompanha.',
    items: ['musicalGenre', 'musicalArtist', 'instrument', 'playedSport', 'watchedSport', 'supporting'],
  },
  {
    title: 'Pequenos grandes gostos',
    description: 'Preferências que deixam o cartão com a sua cara.',
    items: ['food', 'color', 'number'],
  },
  {
    title: 'Quem sou',
    description: 'Um pouco sobre sua história e suas ideias.',
    items: ['name', 'realCountry', 'birthdate', 'personality', 'religion', 'politicalIdeology'],
  },
  {
    title: 'Horizontes',
    description: 'Planos, sonhos e lugares que chamam por você.',
    items: ['dreamProfession', 'dreamCountry'],
  },
];

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Confira se o servidor está ligado.');
  }

  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string'
      ? data.error
      : 'Não foi possível concluir a solicitação.';
    throw new Error(message);
  }

  return data as T;
}

function App() {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [country, setCountry] = useState('');
  const [card, setCard] = useState<Card | null>(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savingTasteId, setSavingTasteId] = useState<number | null>(null);
  const [dirtyTasteIds, setDirtyTasteIds] = useState<Set<number>>(new Set());
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');
  const savedTastes = useRef<Map<number, Taste>>(new Map());

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/status`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data: { dBSystem_connected?: boolean }) => {
        if (active) setApiStatus(data.dBSystem_connected ? 'online' : 'offline');
      })
      .catch(() => {
        if (active) setApiStatus('offline');
      });
    return () => { active = false; };
  }, []);

  function enterCard(nextCard: Card, nextCredentials: Credentials) {
    setCard(nextCard);
    setCredentials(nextCredentials);
    setPassword('');
    savedTastes.current = new Map(nextCard.tastes.map((taste) => [taste.id, { ...taste }]));
    setDirtyTasteIds(new Set());
    setErrorMessage('');
    setNotice('Seu cartão está pronto. Edite os gostos para deixá-lo ainda mais seu.');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setNotice('');
    setIsSubmitting(true);

    const nextCredentials = { username: username.trim(), password };
    try {
      if (isRegistering) {
        const result = await apiRequest<{ newCard: Card }>('/register', {
          method: 'POST',
          body: JSON.stringify({
            ...nextCredentials,
            tastes: [
              { title: 'name', value: fullName.trim() },
              { title: 'realCountry', value: country.trim() },
            ],
          }),
        });
        enterCard(result.newCard, nextCredentials);
      } else {
        const result = await apiRequest<{ card: Card }>('/identification', {
          method: 'POST',
          body: JSON.stringify(nextCredentials),
        });
        enterCard(result.card, nextCredentials);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Algo deu errado. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function changeTaste(taste: Taste, changes: Partial<Pick<Taste, 'value' | 'isPrivate'>>) {
    const updated = { ...taste, ...changes };
    setCard((current) => current
      ? { ...current, tastes: current.tastes.map((item) => item.id === taste.id ? updated : item) }
      : current);

    const original = savedTastes.current.get(taste.id);
    const isDirty = !original || updated.value !== original.value || updated.isPrivate !== original.isPrivate;
    setDirtyTasteIds((current) => {
      const next = new Set(current);
      if (isDirty) next.add(taste.id);
      else next.delete(taste.id);
      return next;
    });
    setNotice('');
  }

  async function saveTaste(taste: Taste) {
    if (!credentials) return;
    setSavingTasteId(taste.id);
    setErrorMessage('');
    setNotice('');

    try {
      const updated = await apiRequest<Taste>(`/tastes/${taste.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...credentials,
          value: taste.value,
          isPrivate: taste.isPrivate,
        }),
      });
      savedTastes.current.set(updated.id, { ...updated });
      setCard((current) => current
        ? { ...current, tastes: current.tastes.map((item) => item.id === updated.id ? updated : item) }
        : current);
      setDirtyTasteIds((current) => {
        const next = new Set(current);
        next.delete(updated.id);
        return next;
      });
      setNotice(`${tasteLabels[updated.title] ?? updated.title} salvo.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível salvar este gosto.');
    } finally {
      setSavingTasteId(null);
    }
  }

  function signOut() {
    setCard(null);
    setCredentials(null);
    setPassword('');
    setDirtyTasteIds(new Set());
    setErrorMessage('');
    setNotice('');
  }

  const filledCount = card?.tastes.filter((taste) => taste.value.trim()).length ?? 0;

  return (
    <main className={`app-shell${card ? ' app-shell--profile' : ''}`}>
      <div className="ambient ambient--one" aria-hidden="true" />
      <div className="ambient ambient--two" aria-hidden="true" />

      <header className="site-header">
        <a className="brand" href="#top" aria-label="PUC, início">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand-name">puc<span>.</span></span>
        </a>
        <div className={`api-indicator api-indicator--${apiStatus}`} aria-live="polite">
          <span className="api-dot" />
          {apiStatus === 'checking' ? 'Conectando à API' : apiStatus === 'online' ? 'API conectada' : 'API indisponível'}
        </div>
      </header>

      {!card ? (
        <section className="auth-layout" id="top">
          <div className="intro-panel">
            <p className="eyebrow"><span className="eyebrow-line" /> PERSONAL UNIVERSE CARD</p>
            <h1>Um cartão.<br /><em>Todo o seu</em><br />universo.</h1>
            <p className="intro-copy">Junte as pequenas coisas que fazem você ser você — seus favoritos, suas ideias e seus próximos destinos.</p>
            <div className="preview-card" aria-label="Prévia de um cartão PUC">
              <div className="preview-topline"><span>PUC / 001</span><span>SEU UNIVERSO</span></div>
              <div className="preview-art" aria-hidden="true">
                <span className="preview-orbit preview-orbit--outer" />
                <span className="preview-orbit preview-orbit--inner" />
                <span className="preview-sun" />
                <span className="preview-star">✳</span>
              </div>
              <div className="preview-bottomline"><strong>feito de você</strong><span>✦</span></div>
            </div>
            <div className="palette-note"><span /> <span /> <span /> <span /> <span /> <small>uma coleção de tudo que importa</small></div>
          </div>

          <div className="auth-panel">
            <div className="auth-panel-top">
              <span className="form-step">{isRegistering ? '01 / COMEÇAR' : 'BEM-VINDA(O) DE VOLTA'}</span>
              <span className="auth-stamp">✳</span>
            </div>
            <h2>{isRegistering ? 'Crie seu cartão' : 'Entre no seu universo'}</h2>
            <p className="form-intro">{isRegistering ? 'Só o essencial para começar. Você completa o resto depois.' : 'Seu universo está esperando por você.'}</p>

            {errorMessage && <div className="message message--error" role="alert">{errorMessage}</div>}

            <form className="auth-form" onSubmit={handleSubmit}>
              {isRegistering && (
                <>
                  <label className="field-label" htmlFor="full-name">Como podemos te chamar?</label>
                  <input
                    id="full-name"
                    className="text-input"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Seu nome"
                    autoComplete="name"
                    required
                  />
                  <label className="field-label" htmlFor="country">De onde você é?</label>
                  <input
                    id="country"
                    className="text-input"
                    value={country}
                    onChange={(event) => setCountry(event.target.value)}
                    placeholder="Seu país"
                    autoComplete="country-name"
                    required
                  />
                </>
              )}
              <label className="field-label" htmlFor="username">Nome de usuário</label>
              <input
                id="username"
                className="text-input"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Como você vai entrar?"
                autoComplete="username"
                required
              />
              <label className="field-label" htmlFor="password">Senha</label>
              <input
                id="password"
                className="text-input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Sua senha"
                autoComplete={isRegistering ? 'new-password' : 'current-password'}
                required
              />
              <button className="primary-button" type="submit" disabled={isSubmitting || apiStatus === 'offline'}>
                <span>{isSubmitting ? 'Só um instante…' : isRegistering ? 'Criar meu cartão' : 'Entrar no meu cartão'}</span>
                <span className="button-arrow" aria-hidden="true">↗</span>
              </button>
            </form>

            <div className="auth-switch">
              <span>{isRegistering ? 'Já tem um cartão?' : 'Ainda não tem seu cartão?'}</span>
              <button type="button" onClick={() => { setIsRegistering(!isRegistering); setErrorMessage(''); }}>
                {isRegistering ? 'Entrar' : 'Criar agora'}
              </button>
            </div>
            <p className="privacy-note"><span aria-hidden="true">✦</span> Seus gostos são seus. Você escolhe o que manter privado.</p>
          </div>
        </section>
      ) : (
        <section className="profile-view" id="top">
          <div className="profile-hero">
            <div className="profile-hero-copy">
              <p className="eyebrow"><span className="eyebrow-line" /> SEU PERSONAL UNIVERSE CARD</p>
              <h1>Oi, {card.tastes.find((taste) => taste.title === 'name')?.value || card.username}<span>.</span></h1>
              <p>Um retrato em construção — do seu jeito, no seu tempo.</p>
            </div>
            <div className="profile-actions">
              <div className="completion-badge"><strong>{filledCount}<span>/{card.tastes.length}</span></strong><small>gostos preenchidos</small></div>
              <button className="quiet-button" type="button" onClick={signOut}>Sair <span aria-hidden="true">↗</span></button>
            </div>
            <div className="hero-flower" aria-hidden="true">✳</div>
          </div>

          {errorMessage && <div className="message message--error profile-message" role="alert">{errorMessage}</div>}
          {notice && <div className="message message--success profile-message" role="status">{notice}</div>}

          <div className="profile-section-heading">
            <div><span className="section-kicker">SEU CARTÃO</span><h2>O que faz seu universo</h2></div>
            <span className="edit-hint">Edite um campo e salve para atualizar.</span>
          </div>

          <div className="taste-groups">
            {tasteGroups.map((group, index) => {
              const groupTastes = group.items
                .map((title) => card.tastes.find((taste) => taste.title === title))
                .filter((taste): taste is Taste => Boolean(taste));
              return (
                <section className="taste-group" key={group.title}>
                  <header className="taste-group-header">
                    <span className="group-number">0{index + 1}</span>
                    <div><h3>{group.title}</h3><p>{group.description}</p></div>
                    <span className="group-count">{groupTastes.filter((taste) => taste.value.trim()).length}/{groupTastes.length}</span>
                  </header>
                  <div className="taste-grid">
                    {groupTastes.map((taste) => {
                      const isDirty = dirtyTasteIds.has(taste.id);
                      const isSaving = savingTasteId === taste.id;
                      return (
                        <article className={`taste-card${isDirty ? ' taste-card--dirty' : ''}`} key={taste.id}>
                          <div className="taste-card-heading">
                            <label htmlFor={`taste-${taste.id}`}>{tasteLabels[taste.title] ?? taste.title}</label>
                            {taste.isMandatory && <span className="required-mark" title="Obrigatório">*</span>}
                          </div>
                          <div className="taste-edit-row">
                            <input
                              id={`taste-${taste.id}`}
                              className="taste-input"
                              value={taste.value}
                              onChange={(event) => changeTaste(taste, { value: event.target.value })}
                              placeholder="Ainda não preenchido"
                              aria-required={taste.isMandatory}
                              disabled={isSaving}
                            />
                            <button
                              className="save-button"
                              type="button"
                              aria-label={`Salvar ${tasteLabels[taste.title] ?? taste.title}`}
                              title={isDirty ? 'Salvar alteração' : 'Nenhuma alteração'}
                              disabled={!isDirty || isSaving}
                              onClick={() => saveTaste(taste)}
                            >
                              {isSaving ? '…' : isDirty ? '↗' : '✓'}
                            </button>
                          </div>
                          <label className="privacy-control">
                            <input
                              type="checkbox"
                              checked={taste.isPrivate}
                              onChange={(event) => changeTaste(taste, { isPrivate: event.target.checked })}
                              disabled={isSaving}
                            />
                            <span className="privacy-switch" aria-hidden="true" />
                            <span>{taste.isPrivate ? 'Privado' : 'Visível no cartão'}</span>
                          </label>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
          <footer className="profile-footer"><span>PUC / PERSONAL UNIVERSE CARD</span><span>feito de você, para você ✦</span></footer>
        </section>
      )}
    </main>
  );
}

export default App;
