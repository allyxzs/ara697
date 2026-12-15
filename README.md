# ARA 697 · Ponte de Agentes

![Demonstração da mesa redonda: o pulso da delegação viajando pelo barbante entre os telefones de lata](assets/demo.gif)

<p align="center"><img src="assets/logo.svg" width="110" alt="Logo do ARA 697: mesa redonda de madeira com telefones de lata ligados por barbante"></p>

**Agentes ARA conversando e delegando entre si — envelope, capacidades e fila, numa mesa redonda de telefones de lata.**

Quando um agente precisa de outro, ele não precisa saber o número nem
gritar pela rede: ele declara a **capacidade** que procura, e a Ponte
escolhe quem a declarou, com a fila mais curta, entrega um **envelope**
com remetente, destino, TTL e correlação — e traz a resposta de volta
pelo mesmo barbante. Tudo é um modelo local e determinístico: nenhum
agente de verdade é chamado, nenhuma conexão sai da máquina, e segredos
na carga são mascarados antes de entrar no histórico.

É o agente **697** da família ARA **6xx de Automação & Integrações**:
TypeScript só com a biblioteca padrão do Node 22+ (type stripping
nativo), local e privado, sem nuvem, sem conta, sem telemetria, zero
dependências.

## O que ele faz

- **Registro de capacidades** — cada agente entra na mesa com número,
  nome e capacidades (`webhooks`, `fila`, `eventos`, `catalogo`…).
  Duplicidade, número inválido e agente sem capacidade são recusados
  com explicação.
- **Envelope de mensagem** — `id`, `de`, `para`, tipo
  (`pedido`/`resposta`/`aviso`), capacidade, carga, data, TTL e
  correlação com o pedido original.
- **Delegação por capacidade** — quem pede não escolhe o número: a
  Ponte descobre os candidatos (sem acento, sem caixa), prefere a
  **fila mais curta** e desempata pelo menor número, sempre do mesmo
  jeito.
- **Fila por agente** — pedidos esperam na fila do destino; o
  atendimento simulado responde com correlação e eco mascarado.
- **Máscara de segredos** — chaves como `token`, `senha`, `apiKey` ou
  `segredo` viram `***` recursivamente, antes de qualquer registro.
- **Métricas da conversa** — mensagens por tipo, enviadas/recebidas e
  fila por agente, e o mapa capacidade → agentes.

## Demo (saída real, determinística e offline)

```text
$ ./bin/ara697 demo
ARA 697 · Ponte de Agentes — mesa redonda de 7 agentes (demo offline, 2026-12-15T13:00:00-03:00)
msg-0001 600 → 604 [webhooks] carga={"origem":"formulario","token":"***"}
msg-0002 604 → 600 resposta a msg-0001: Webhooks Hub atendeu "webhooks" (simulação local)
msg-0003 600 → 622 [fila] carga={"tarefa":"publicar-relatorio","tentativas":3}
msg-0004 622 → 600 resposta a msg-0003: Fila de Tarefas atendeu "fila" (simulação local)
msg-0005 697 → 698 [eventos] carga={"topico":"pedido.criado"}
msg-0006 698 → 697 resposta a msg-0005: Barramento de Eventos atendeu "eventos" (simulação local)
msg-0007 604 → 629 [catalogo] carga={"pergunta":"quem sabe replay?"}
msg-0008 629 → 604 resposta a msg-0007: Central de Automações atendeu "catalogo" (simulação local)
msg-0009 622 → 697 [descobrir] carga={"capacidade":"replay"}
msg-0010 697 → 622 resposta a msg-0009: Ponte de Agentes atendeu "descobrir" (simulação local)
aviso da Central Suprema registrado na fila do 697 (2 pendente)
total: 11 mensagens (5 pedidos, 5 respostas, 1 aviso) entre 7 agentes
segredo da carga mascarado como *** antes de entrar no histórico
```

A mesa da demo reúne agentes reais da família (600 Orquestrador, 604
Webhooks Hub, 622 Fila de Tarefas, 629 Central de Automações, 697, 698
Barramento de Eventos e 699 Central Suprema) com data fixa.

![Print da mesa redonda com os sete telefones de lata e os barbantes das delegações](assets/print.png)

![Gráfico de mensagens enviadas e recebidas por agente na demo](assets/grafico.svg)

## Como rodar

Requer Node 22+ (type stripping nativo). Sem `npm install`: zero
dependências.

```bash
./bin/ara697 demo                            # conversa simulada
./bin/ara697 delegar exemplo/delegacao.json  # sua mesa, seus pedidos
./bin/ara697 grafico > assets/grafico.svg    # gráfico determinístico
./bin/ara697 serve                           # mesa em http://127.0.0.1:6970
./bin/ara697 --version
make check                                   # testes + gráfico byte a byte
```

O arquivo de delegação declara `agentes` (número, nome, capacidades) e
`pedidos` (`de`, `capacidade`, `carga`) — ver `exemplo/delegacao.json`.

## API (só 127.0.0.1:6970)

| Rota | O que devolve |
|---|---|
| `GET /` | a mesa redonda com telefones de lata e barbantes |
| `GET /api/health` | `{"ok":true,"agente":"ara697","porta":6970}` |
| `GET /api/demo` | linhas e métricas da demo |
| `GET /api/agentes` | agentes da mesa e métricas da conversa |
| `POST /api/delegar` | `{"de":600,"capacidade":"eventos","carga":{...}}` → escolhido, motivo, pedido e resposta (422 se ninguém declara a capacidade) |

## Testes

```bash
node --test tests/*.test.ts
```

Cobrem registro e validações, descoberta sem acento, escolha por fila
mais curta, máscara de segredos, fila e métricas, demo/gráfico
determinísticos, servidor (health/demo/agentes/página/POST) e a CLI no
exemplo. O CI (`.github/workflows/ci.yml`, ubuntu-24.04) roda testes,
demo, exemplo e o diff do gráfico.

## Privacidade

Local e privado por construção: o servidor escuta só em
`127.0.0.1:6970`, não há CDN, fonte externa, telemetria nem chamada de
rede. A delegação é uma **simulação** do protocolo — nenhum outro
agente é executado ou contatado de verdade — e segredos na carga são
mascarados antes de serem guardados ou exibidos.

## Licença

MIT — Copyright (c) 2026 allyxzs. Ver [LICENSE](LICENSE).
