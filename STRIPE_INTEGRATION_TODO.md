# Stripe — Lojinha da Zenkatu

A loja usa Stripe Checkout no modo **embedded form** (`ui_mode: "form"`, API `2026-11-18.endive`, SDK `stripe` 23.x). O servidor cria a sessão, o navegador monta o formulário da Stripe e o webhook entrega os itens comprados.

## Values to Replace

**Files containing placeholders:**
- [artifacts/api-server/src/routes/loja.ts](artifacts/api-server/src/routes/loja.ts)
- [artifacts/zenkatu/src/pages/loja-checkout.tsx](artifacts/zenkatu/src/pages/loja-checkout.tsx)

| Field | Current Value | What to Set |
|-------|---------------|-------------|
| Line items | Gerados com `price_data` a partir do preço do item no banco | Se preferir preços fixos na Stripe, troque por `{ price: "price_...", quantity: 1 }` usando o Price ID do Dashboard. Hoje o preço vem do painel `/admin/loja`. |
| `return_url` | `${origem}/loja?pago=1&session_id={CHECKOUT_SESSION_ID}` | Já aponta para a loja do próprio site. Troque só se quiser outra página de retorno. |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Não definido no repositório | Chave pública `pk_live_...` ou `pk_test_...` nas variáveis da Vercel. Sem ela o formulário não abre. |
| `STRIPE_SECRET_KEY` | Lida do ambiente | Chave secreta `sk_...` (já configurada na Vercel). |
| `STRIPE_WEBHOOK_SECRET` | Lida do ambiente | Segredo `whsec_...` do endpoint `https://SEU-DOMINIO/api/loja/stripe/webhook`. |

## Configured Parameters

**Files containing these parameters:**
- [artifacts/api-server/src/routes/loja.ts](artifacts/api-server/src/routes/loja.ts)

| Parameter | Value |
|-----------|-------|
| `ui_mode` | `form` |
| `mode` | `payment` |
| `billing_address_collection` | `auto` |
| `phone_number_collection` | `{ enabled: false }` |
| `automatic_tax` | `{ enabled: false }` |
| `submit_type` | `auto` |
| `integration_identifier` | `custom_embedded_web_0002` |

`payment_method_collection` não é enviado porque só vale no modo `subscription`.

## Setup and next steps

### Variáveis de ambiente (Vercel → Settings → Environment Variables)

| Nome | Onde usar | Valor |
|------|-----------|-------|
| `STRIPE_SECRET_KEY` | servidor | `sk_live_...` (já configurada) |
| `STRIPE_WEBHOOK_SECRET` | servidor | `whsec_...` do endpoint abaixo |
| `VITE_STRIPE_PUBLISHABLE_KEY` | navegador (build) | `pk_live_...` |

Depois de adicionar ou mudar `VITE_STRIPE_PUBLISHABLE_KEY`, faça um novo deploy: o Vite grava a chave no build.

### Webhook

Endpoint: `POST https://SEU-DOMINIO/api/loja/stripe/webhook`  
Evento: `checkout.session.completed`

O corpo bruto é lido antes do `express.json` em [artifacts/api-server/src/app.ts](artifacts/api-server/src/app.ts), então a assinatura é validada. Sem `STRIPE_WEBHOOK_SECRET`, o handler aceita o JSON sem validar (só para teste local).

### Estrutura criada

| Arquivo | Função |
|---------|--------|
| [lib/db/src/schema/loja.ts](lib/db/src/schema/loja.ts) | Tabelas de itens, categorias, coleções e compras. |
| [artifacts/api-server/src/routes/loja.ts](artifacts/api-server/src/routes/loja.ts) | Catálogo, compras, equipar, checkout, webhook e CRUD do admin. |
| [artifacts/zenkatu/src/pages/loja.tsx](artifacts/zenkatu/src/pages/loja.tsx) | Loja em `/loja`. |
| [artifacts/zenkatu/src/pages/loja-checkout.tsx](artifacts/zenkatu/src/pages/loja-checkout.tsx) | Formulário de pagamento em `/loja/checkout`. |
| [artifacts/zenkatu/src/pages/admin-loja.tsx](artifacts/zenkatu/src/pages/admin-loja.tsx) | Painel em `/admin/loja`. |
| [artifacts/zenkatu/src/components/profile-avatar.tsx](artifacts/zenkatu/src/components/profile-avatar.tsx) | Moldura, insígnia, cor e efeito no perfil. |
| [artifacts/zenkatu/src/lib/loja.ts](artifacts/zenkatu/src/lib/loja.ts) | Tipos, hooks e carrinho. |

### Como funciona

1. O admin cria itens em `/admin/loja` (tipo, raridade, preço, desconto, categoria, coleção, cores, PNG da moldura, camada e animação).
2. O usuário adiciona itens ao carrinho em `/loja` e vai para `/loja/checkout`.
3. O servidor cria a Checkout Session e devolve `client_secret`.
4. A Stripe monta o formulário no site; a confirmação cria o pagamento.
5. O webhook grava a compra em `loja_compras`. A tela de checkout também chama `/api/loja/checkout/:id/sincronizar` como reserva, caso o webhook demore.
6. O usuário equipa o item em "Meus itens". A moldura, a insígnia, a cor do nome e o efeito aparecem no Descobrir, no perfil público e nos comentários.

### Testes

Use o modo de teste da Stripe com `pk_test_...` e `sk_test_...`:

| Cartão | Resultado |
|--------|-----------|
| `4242 4242 4242 4242` | Pagamento aprovado |
| `4000 0000 0000 3220` | Exige autenticação 3D Secure |
| `4000 0000 0000 9995` | Recusado por saldo insuficiente |

Validade futura e CVC de 3 dígitos.

### Próximos passos

- Criar os endpoints de reembolso e estorno, se a loja aceitar devolução.
- Adicionar histórico de pedidos com nota fiscal, se necessário.
- Trocar `price_data` por Price IDs se quiser controlar os preços direto no Dashboard da Stripe.
- Revisar os preços e descontos em `/admin/loja` antes de abrir a loja.

### Links

- https://docs.stripe.com/checkout/embedded/quickstart
- https://dashboard.stripe.com/webhooks
- https://support.stripe.com
- https://docs.stripe.com/mcp
