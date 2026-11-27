# Orbe — site

Landing page do Orbe, uma plataforma fictícia de gestão de projetos para equipes pequenas.

## Stack

- **Cliente:** React 19 + TypeScript + Vite (build em `dist/`)
- **Servidor:** Node + Express 5 (`server/`), que serve o build e a API em `0.0.0.0:$PORT`
- **Testes:** `node:test` cobrindo a API

## Como rodar

```bash
npm install
npm run build      # gera dist/
npm start          # http://localhost:3000
```

Durante o desenvolvimento, com recarga automática:

```bash
npm start          # API na porta 3000
npm run dev        # Vite na porta 5173, com proxy de /api para 3000
```

## Scripts

| Script | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento do Vite |
| `npm run build` | Build de produção do cliente |
| `npm start` | Sobe o Express servindo `dist/` + API |
| `npm run typecheck` | Verificação de tipos (`tsc --noEmit`) |
| `npm test` | Testes da API |

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Status do serviço e uptime |
| `GET` | `/api/plans` | Planos, preços mensais/anuais e recursos |
| `POST` | `/api/contact` | Recebe `{ name, email, message }`; valida e devolve protocolo |

O formulário de contato usa `POST /api/contact` e exibe erros por campo, além de um protocolo
de envio no sucesso. Mensagens ficam em memória (limite de 500) — para produção, troque o array
`messages` por um banco de dados.

## Página

- Hero com prévia do produto em HTML/CSS (sem imagens externas)
- Recursos, como funciona, planos (preços vindos da API), depoimentos, FAQ e contato
- Tema claro/escuro com preferência salva em `localStorage`
- Layout responsivo com menu mobile e respeito a `prefers-reduced-motion`
