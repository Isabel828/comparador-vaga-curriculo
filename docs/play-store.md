# Publicar o app na Google Play

O app já é um PWA completo (manifesto, ícones, atalhos, capturas de tela, funcionamento sem internet e política de privacidade). Para a Play Store, ele é empacotado como TWA (Trusted Web Activity): um app Android que abre o site em tela cheia, sem barra do navegador, e se atualiza sozinho quando o site muda.

## O que precisa e quanto custa

| Item | Custo | Quem faz |
|---|---|---|
| Conta de desenvolvedor no Google Play Console | taxa única de cadastro (confira o valor atual no Play Console) | a dona da conta |
| Pacote Android (.aab) gerado pelo PWABuilder | gratuito | qualquer pessoa |
| Arquivo `assetlinks.json` no site | gratuito | commit no repositório do portfólio |

Contas pessoais novas no Play Console precisam de um teste fechado com testadores por um período antes de publicar para todo mundo; o Play Console mostra as regras atuais na hora.

## Passo a passo

1. Abra [pwabuilder.com](https://www.pwabuilder.com), cole `https://isabel828.github.io/comparador/` e toque em **Start**.
2. Em **Package for stores**, escolha **Android** → **Generate package**.
   - Package ID: `io.github.isabel828.vagaxcv`
   - App name: `Vaga x Currículo` · Launcher name: `Vaga x CV`
   - Signing key: **Create new** (o PWABuilder gera a chave e mostra a senha).
3. Baixe o zip. Guarde **o arquivo `signing.keystore` e as senhas** em lugar seguro (Google Drive pessoal, por exemplo): sem eles não dá para publicar atualizações. Nunca coloque esse arquivo no GitHub.
4. Dentro do zip há um `assetlinks.json`. Ele precisa ficar em `https://isabel828.github.io/.well-known/assetlinks.json`: crie a pasta `.well-known` na raiz do repositório `isabel828.github.io` e coloque o arquivo lá (o conteúdo é público, sem senha). Sem esse arquivo, o app abre com a barra do navegador em cima.
5. No Play Console: **Criar app** → envie o arquivo `.aab` em **Teste fechado** (ou **Produção**, quando liberado).
6. Preencha a página da loja com os textos abaixo, as capturas de `web/capturas/` e o ícone `web/icone-512.png`.
7. Em **Política de privacidade**, use `https://isabel828.github.io/comparador/privacidade.html`.
8. Em **Segurança dos dados**: o app não coleta dados (tudo fica no aparelho); quando a pessoa liga a IA com a própria chave, o texto vai direto ao provedor escolhido por ela.

## Textos da página da loja

**Nome:** Vaga x Currículo

**Descrição curta (até 80 caracteres):**
Compare a vaga com o seu currículo, ajuste o PDF e acompanhe candidaturas.

**Descrição completa:**

Cole a vaga e o seu currículo e veja, em segundos, quais requisitos você já cobre, o que falta e onde cada competência aparece no seu currículo.

• Currículo em PDF ajustado para cada vaga, em 6 modelos, com cor, fonte e foto à sua escolha, em português, inglês ou espanhol
• Nota do currículo para sistemas de recrutamento (Gupy, LinkedIn, Sólides, InfoJobs e outros)
• Mensagem para o recrutador, carta de apresentação e respostas prontas para formulários, com pretensão salarial sugerida
• Treino e simulado de entrevista por voz, com nota de cada resposta
• Vagas do dia de vários sites e editais de concursos, seletivos, mestrado e bolsas
• Lembretes de prazo, entrevista e retorno, com agenda do celular
• Painel da sua busca: candidaturas, respostas, entrevistas e o que mais funciona
• Alerta de golpe e consulta da empresa pelo CNPJ
• Funciona sem internet, sem conta, e tudo fica só no seu aparelho
• Tema escuro

IA opcional: use a sua própria chave gratuita do Google Gemini, da Groq ou do OpenRouter. O app nunca inventa experiência: tudo sai do que já está no seu currículo.

**Categoria:** Empresas (ou Produtividade) · **Classificação:** Livre
