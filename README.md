# Comparador de Vaga x Currículo

**Mostra quais requisitos de uma vaga o currículo cobre, o que falta e o que estudar**

`Python 3.12` · `Streamlit` · `JavaScript (PWA)` · `LLM opcional com validação` · `209 testes automatizados`

**Usar no celular:** [isabel828.github.io/comparador](https://isabel828.github.io/comparador/)

Quem procura emprego lê dezenas de vagas e precisa decidir rápido onde vale se candidatar e o que estudar. A aplicação recebe a descrição da vaga e o currículo (texto ou PDF), separa os requisitos obrigatórios dos diferenciais, compara com as competências do currículo e mostra a cobertura, as lacunas e uma sugestão de estudo para cada uma.

<img src="docs/tela.png" alt="Tela do comparador com a cobertura dos requisitos e o plano de estudo" width="820">

## Aplicativo para celular

<img src="docs/app-quatro-telas.png" alt="Quatro telas do app: comparar, resultado, vagas do dia com próximas datas e painel, e o tema escuro" width="820">

[Vídeo de 30 segundos mostrando o app](docs/demo.mp4) · [Abrir o app](https://isabel828.github.io/comparador/) · [Política de privacidade](https://isabel828.github.io/comparador/privacidade.html) · [Como publicar na Google Play](docs/play-store.md)

### O que diferencia o app

- **Identifica o sistema de recrutamento (ATS) da vaga** pelo link ou pelo texto (Gupy, LinkedIn, Sólides, Empregare, Pandapé, InfoJobs, Vagas.com, Catho, Workday, Greenhouse, Lever, SuccessFactors, Taleo e outros) e dá dicas para aquele sistema.
- **Checa o currículo para ATS** e dá uma nota de 0 a 100, com o que ajustar: texto legível, e-mail e telefone, links, resumo, títulos das seções, datas, resultados com números, tamanho, formatação simples e palavras-chave da vaga.
- **7 modelos de currículo** (Executivo, Lateral clara, Elegante, Moderno, Minimalista, Destaque e ATS simples; o Destaque tem cabeçalho colorido, uma coluna só e projetos e conquistas num quadro), com fontes Lato e Crimson Text, datas alinhadas à direita e competências da vaga em destaque. Todos têm texto selecionável, e cada um mostra o nível de leitura por ATS. Quando a vaga é de um sistema conhecido e o modelo tem duas colunas, o app avisa e mostra como aquele sistema lê o currículo.
- **Estilo livre:** qualquer cor de destaque (7 prontas e seletor de cor), fonte, tamanho do texto, espaço entre seções e linhas, margem, alinhamento justificado, títulos em inglês e foto opcional, com prévia da página antes de baixar.
- **Quadro de candidaturas** em colunas (Salva, Me candidatei, Entrevista, Proposta, Aprovada, Recusada), com os documentos já prontos de cada vaga (currículo, carta, mensagem).
- **Vagas semelhantes:** agrupa as vagas parecidas pelos requisitos e pelo título, e reaproveita o resumo já ajustado numa delas, para não refazer o currículo a cada vaga.
- **Candidatar agora:** num toque, baixa o currículo ajustado no modelo escolhido, abre a vaga e marca a candidatura.
- **Vagas compatíveis:** ordena pela aderência, filtra as compatíveis (70% ou mais dos obrigatórios) e aceita várias vagas coladas de uma vez, separadas por `---`.
- **Vagas do dia:** um robô no GitHub Actions busca vagas novas todo dia de manhã (Adzuna e Jooble para vagas do Brasil, Gupy e Get on Board, repositórios de vagas de comunidades brasileiras no GitHub, Remotive e Jobicy para vagas remotas, com o Jobicy filtrado para vagas júnior que contratam da América Latina, Google Notícias para editais de concursos, seletivos, mestrado, especialização e bolsas, e Querido Diário para concursos e seletivos publicados nos diários oficiais das prefeituras). Com uma chave do Gemini ou do Groq nos segredos do repositório, o robô lê o texto público de cada vaga nova e guarda requisitos, escolaridade, tipo, modalidade e um resumo em português, o que traduz as vagas em inglês e melhora a comparação; o currículo nunca passa pelo robô e o app mostra cada uma com a aderência ao currículo mais compatível, com os botões Ver vaga, Comparar e Não combina. O robô e os termos de busca ficam no repositório do portfólio (`scripts/buscar_vagas.py` e `comparador/busca-vagas.json`).
- **Confiança da vaga:** aponta sinais comuns de golpe (pedido de taxa, Pix, dados bancários, ganho fácil, contato só por WhatsApp, e-mail pessoal, pressa) e confere a empresa pelo CNPJ na BrasilAPI (Receita Federal, gratuita e sem chave): nome, situação, cidade, data de abertura e atividade.
- **Todas as cidades do Brasil na busca**, pela API de localidades do IBGE (gratuita, sem chave).
- **IA com reserva:** Gemini, Groq, OpenRouter (modelos gratuitos), ChatGPT ou Claude, cada um com a própria chave. Se o escolhido falhar ou atingir o limite, o app tenta o outro que tiver chave salva.
- **Lembretes e agenda:** prazo de inscrição, data e hora da entrevista e dia de cobrar retorno (marcado sozinho 7 dias depois da candidatura). O app lista as próximas datas, avisa ao abrir (e na barra de notificações do celular, se a pessoa ligar) e gera um arquivo de agenda (.ics) com alarme, que abre no Google Agenda, no Outlook ou no Calendário.
- **Painel da busca:** funil de comparadas, candidaturas, respostas, entrevistas e propostas, taxas de resposta e de entrevista, candidaturas por semana e quais sites, currículos, modelos de PDF e faixas de aderência dão mais entrevista, com conclusões em texto.
- **Treino de entrevista com retorno:** a pessoa escreve ou fala a resposta (reconhecimento de voz do navegador, em português) e recebe uma avaliação feita no aparelho, pelo método STAR (situação, ação, resultado, número, tamanho). Com IA, recebe pontos fortes, o que melhorar e uma versão reescrita só com fatos da resposta e do currículo; uma versão com número que não estava no material é descartada.
- **Perfil do LinkedIn:** a pessoa cola título, "Sobre" e competências, e o app compara com as competências mais pedidas nas vagas comparadas, separando as que já estão no currículo (podem ir para o perfil agora) das que precisam ser estudadas, e aponta problemas de título e "Sobre". Com IA, sugere título, "Sobre" e competências só com fatos do currículo. Nada é lido nem alterado no LinkedIn.
- **Frases de conquista:** a pessoa responde o que fez, com quais ferramentas, para quem e o resultado, e o app monta a frase no formato ação, ferramenta, contexto e resultado. Com IA, dá três versões e descarta as que têm número que a pessoa não escreveu.
- **Celular e computador:** "Enviar cópia" abre o compartilhamento do celular (Google Drive, WhatsApp, e-mail); no outro aparelho, "Restaurar cópia" junta as duas cópias e fica com a versão mais nova de cada vaga e currículo.
- **Currículo em inglês:** para vagas em inglês (o app avisa quando a vaga está em inglês), a IA traduz o currículo, o resumo e as competências sem acrescentar nada; uma tradução com número que não está no original é recusada. O PDF sai com os títulos das seções em inglês, e a tradução fica guardada na vaga até o currículo mudar.
- **Revisão item por item:** cada linha da experiência e dos projetos recebe uma sugestão (verbo de ação no passado, como "Desenvolvimento de painéis" para "Desenvolvi painéis", resultado com número e tamanho), e a pessoa aceita, acrescenta o resultado que ela mesma escreve ou ignora. Nada muda sem o toque dela.
- **Comparar propostas CLT x PJ:** com as tabelas de 2026 do INSS e do Imposto de Renda (isenção até R$ 5 mil e redutor até R$ 7.350), compara o que cai na conta por mês e no ano, com férias, 13º, FGTS e benefícios de um lado, e Simples Nacional, pró-labore e contador do outro, e diz quanto a nota PJ precisa ser para empatar. É uma conta aproximada, com aviso para confirmar com um contador.
- **Antes da entrevista:** links para pesquisar a empresa (site, LinkedIn, Glassdoor, Reclame Aqui e notícias), uma lista do que deixar pronto para marcar e perguntas para fazer no fim, além de um teste rápido de um minuto que transforma o jeito de trabalhar da pessoa em palavras para a pergunta "fale sobre você".
- **Linha do tempo de cada candidatura:** vaga salva, currículo gerado, candidatura enviada, entrevista e próximo passo, com as datas.
- **Formulários mais rápidos:** nome, e-mail, telefone, cidade e links tirados do currículo para copiar com um toque, e todas as respostas prontas de uma vez.
- **Vaga pelo link:** ao colar o link, o app tenta ler a descrição sozinho pelo leitor de páginas gratuito da Jina (só o link sai do aparelho, nunca o currículo). Sites que pedem login, como o LinkedIn, continuam pelo copiar e colar.
- **Aviso que abre a vaga:** os botões do aviso do ntfy abrem o app direto na vaga, destacada nas Vagas do dia.
- **Enviar no WhatsApp:** o PDF vai pelo compartilhar do celular, com a mensagem copiada para colar como legenda; no computador, baixa o PDF e abre o WhatsApp Web.
- **Só testar:** compara sem guardar nada no aparelho; se gostar, um botão salva a vaga e o currículo.
- **Vagas do dia mais completas:** salário e o que a vaga pede no próprio cartão, filtro de vagas remotas que aceitam o Brasil, vagas em inglês do We Work Remotely no robô, e cultura e benefícios da empresa nos dados da vaga.
- **Mais sistemas reconhecidos:** Quickin, Teamtailor, SmartRecruiters, Workable, Breezy e páginas de carreiras das próprias empresas, além de mais competências de design e marketing (UX/UI, pesquisa com usuários, identidade visual, e-mail marketing, métricas e outras) e o calendário de programas de trainee e estágio.
- **Modo estágio e primeiro emprego:** quando o nível é jovem aprendiz, estágio ou primeiro emprego, a vaga é de estágio ou o currículo não tem experiência, o PDF põe Formação, Projetos e Cursos antes da Experiência, o treino de entrevista ganha perguntas para quem está começando e as Vagas do dia ganham o filtro "Sem experiência".
- **Vagas novas compatíveis:** ao abrir, o app avisa quantas vagas do dia têm 70% ou mais de aderência e ainda não foram vistas, também na barra de notificações se os avisos estiverem ligados.
- **Prazo de inscrição automático:** o robô lê a data-limite de inscrição nas vagas e nos editais, e o lembrete entra sozinho quando a vaga é salva no app.
- **Primeiro acesso sem cadastro:** na primeira vez, quatro telas curtas perguntam o nome, a área (19 áreas, de dados e desenvolvimento a saúde, comércio, logística, alimentação e serviços gerais, ou outra escrita pela pessoa) e o momento (de jovem aprendiz e primeiro emprego a sênior), onde trabalhar (remoto, presencial ou os dois; no presencial, numa cidade que pode ser outra, no estado todo ou em qualquer lugar do Brasil), o tipo de contrato (CLT, PJ, freelance ou temporário) e o currículo (PDF, foto ou texto). O app já abre com a busca pronta para o perfil e cumprimenta pelo nome. Não há conta nem senha: o perfil fica no aparelho e pode ser editado em Ajustes.
- **Candidatura passo a passo:** em vez de só baixar o PDF, "Candidatar-se" abre as etapas em ordem: currículo para a vaga, abrir a vaga (ou colar o link e procurar a vaga no Google, LinkedIn, Gupy e Indeed), entrar ou criar a conta na plataforma reconhecida pelo link (Gupy, LinkedIn, Indeed, InfoJobs, Catho, Vagas.com, Sólides, InHire, CIEE, IEL, Super Estágios, Agiel, FAPEMA, 99Freelas, Workana; na InHire, que não tem conta de candidato, o app leva direto ao formulário da vaga e avisa da entrevista por WhatsApp), copiar as respostas do formulário, mandar mensagem ao recrutador e marcar como enviada. O progresso fica salvo na vaga. O app só abre as páginas: login e senha são sempre da pessoa.
- **Candidatura direta por e-mail e WhatsApp:** quando o texto da vaga pede o currículo por e-mail ou WhatsApp (comum em vagas locais e de redes sociais), o app reconhece o endereço, o número e o assunto pedido. No celular, "Enviar currículo por e-mail" gera o PDF e abre o compartilhar já com o arquivo e a mensagem, para escolher o Gmail ou outro app, com o endereço copiado; no computador, abre o e-mail já escrito para anexar o PDF. Para WhatsApp, abre a conversa com a mensagem pronta e permite enviar o PDF. Links de formulário no texto viram o link da vaga. Vagas da Gupy, do LinkedIn e de outras plataformas continuam sendo enviadas no site delas, que não aceita envio por apps de fora.
- **Carta de apresentação para a vaga:** o app monta a carta com o nome da empresa, o que a vaga pede e o currículo mostra, e o que a pessoa ainda estuda. Com IA, a carta é reescrita em quatro parágrafos e recusada se trouxer número que não está no currículo nem na vaga; antes de enviar, o app aponta competências citadas que não estão no currículo e partes entre colchetes para completar. Quando a vaga pede carta e o currículo por e-mail, a carta vai no corpo do e-mail. A carta também sai em Word.
- **Currículo em Word (.docx):** além do PDF, o currículo da vaga sai em Word, numa coluna, com as competências pedidas em negrito e as datas alinhadas à direita, para empresas e sites que pedem esse formato. O arquivo é montado no próprio navegador, sem biblioteca externa.
- **Currículo escaneado ou foto:** quando o PDF não tem texto (escaneado) ou a pessoa envia uma foto do currículo, o app lê o texto da imagem no próprio aparelho (Tesseract.js, em português) e mostra para conferir.
- **Currículo montado por partes:** para quem não tem um currículo pronto, o app pergunta dados, objetivo, experiências (emprego, estágio, informal, voluntário ou projeto), formação, cursos, competências e idiomas, e monta o texto com os títulos que os sistemas reconhecem. Os campos ficam salvos para editar depois.
- **Salvar vaga de qualquer site:** um favorito do navegador ("Salvar no Vaga x Currículo") manda o texto da página aberta, ou só o trecho selecionado, direto para o app, no computador e no celular, inclusive no iPhone, onde o compartilhar do Safari não chega a apps instalados pelo navegador.
- **A empresa respondeu?:** 15 dias depois da candidatura sem resposta registrada, a tela Vagas pergunta se houve entrevista ou recusa (ou pergunta de novo em 15 dias), para a análise "Por que não me chamaram" ter dados.
- **Perfil das plataformas:** no Candidatar-se, para Gupy, LinkedIn, Indeed e outras com perfil, o app mostra o que conferir no perfil e copia o resumo e as competências com as palavras da vaga para colar lá.
- **Vagas novas com o app fechado:** todo dia, quando o robô acha vagas novas, manda um aviso pelo ntfy (serviço gratuito e sem cadastro, com app para Android e iPhone) para quem assina o tópico, e atualiza um feed RSS das Vagas do dia, que pode ser seguido num leitor de notícias ou por e-mail. Nada disso precisa de servidor próprio.
- **Tenho essa experiência:** em cada requisito que o currículo não mostra, a pessoa conta o que fez, onde e com qual palavra, e o app coloca a linha na seção escolhida (Experiência ou Projetos) e a palavra nas competências, compara de novo e mostra a aderência antes e depois. Só entra o que a pessoa escreveu.
- **Corrigir o formato com um toque:** cada ponto da checagem para sistemas de recrutamento tem um botão. Títulos de seção viram nomes que os sistemas reconhecem (e a seção de competências é criada com o que o currículo já mostra), ícones e barras saem do texto, o resumo entra no começo; o que depende da pessoa (contatos, datas, resultados com números) leva direto ao lugar de editar. O cartão separa essa nota de formato da aderência à vaga.
- **Adicionar habilidades com permissão:** antes do ajuste, o app lista o que a vaga pede e o currículo não mostra, por área (técnicas, ferramentas, comportamentais), como obrigatória ou diferencial. A pessoa marca o que tem, pode usar a frase sugerida pelo app (só com o toque dela) e contar onde fez e o resultado. Sem IA, isso já entra no currículo; com IA, vira fato permitido no ajuste. Se a IA colocar outra competência, o app pergunta "Você tem?" em vez de recusar, e tira do texto o que a pessoa não marcar.
- **Ajustar o currículo com IA para a vaga:** a IA reescreve o currículo (com contador de tempo, botão de cancelar e limite de 60 segundos por pedido, para nunca ficar parado) destacando o que a vaga pede e a pessoa já tem, com as palavras da vaga e itens começando por verbo de ação, e escreve o resumo. O app recoloca os contatos, recusa o ajuste se aparecer competência ou número que não estava no currículo, mostra a aderência antes e depois e usa a versão ajustada no PDF daquela vaga.
- **Respostas prontas para formulários:** oito perguntas que quase todo formulário faz (sobre você, por que a empresa, pretensão salarial, início, horário, ponto forte, ponto a desenvolver, futuro), com uma primeira versão tirada do currículo. A pessoa edita uma vez e o app troca o cargo e a empresa a cada vaga, avisando quando ainda há trechos entre colchetes para completar.
- **Pretensão salarial sugerida:** faixa (quartis) dos salários das vagas de título parecido que a pessoa viu, ou o salário de referência quando ainda há poucas vagas com salário.
- **Mensagens de acompanhamento:** depois da candidatura, mensagem para perguntar sobre o processo; depois da entrevista, agradecimento. Ficam na vaga e nas próximas datas.
- **Simulado de entrevista:** o app lê cada pergunta em voz alta (síntese de voz do navegador), conta 2 minutos, transcreve a resposta falada e dá a nota de cada uma e a média.
- **Revisor do currículo:** aponta, com a linha, frases fracas ("responsável por", "auxiliei", "participei de"), adjetivos sem prova, "etc.", "a nível de", frases longas demais e experiência sem nenhum número, com a sugestão de como reescrever.
- **Frases de conquista no currículo:** a frase montada pelo app, ou uma das versões melhoradas pela IA, entra com um toque no fim da seção escolhida (Experiência, Projetos ou outra do currículo).
- **Currículo em espanhol:** além do inglês, o app reconhece vaga em espanhol e gera o currículo traduzido com títulos em espanhol.
- **Termos do robô:** sugere termos de busca tirados das vagas em que a pessoa se candidatou ou que deram 70% ou mais, e leva ao arquivo do robô no GitHub para atualizar a lista.
- **Por que não me chamaram:** a partir de 10 candidaturas com resultado, compara as vagas que chamaram para entrevista com as que ficaram sem resposta (recusa sem entrevista, ou 14 dias sem mudança): aderência, competências que faltavam, nível da vaga, currículo ajustado, carta ou mensagem, nota para ATS, modelo do PDF, rapidez para se candidatar, site, modalidade e idioma. Mostra a taxa de chamada de cada grupo em barras e as três diferenças que mais pesaram, em texto. São padrões, não certezas: o recrutador quase nunca diz o motivo.
- **Tendência do mercado:** o robô guarda, por mês, quantas vagas novas apareceram, de onde vieram e os requisitos mais pedidos; o app mostra o mês atual com a variação em relação ao anterior. O app também avisa quando a lista do robô está com 2 dias ou mais sem atualizar.
- **Tema escuro e acessibilidade:** tema automático pelo aparelho ou escolhido em Ajustes, contraste conferido nos dois temas (sem violações WCAG A e AA na checagem automática do axe), foco visível, rótulos nos campos criados pelo app e menos animação para quem pede no aparelho.
- **Sem limite de vagas salvas.**

<img src="docs/modelos-curriculo.png" alt="Os seis modelos de currículo com cores, fontes e foto diferentes" width="820">

<img src="docs/estilo-e-quadro.png" alt="Painel de estilo, prévia do PDF e quadro de candidaturas" width="820">

<img src="docs/modelos-e-ats.png" alt="Os quatro modelos de currículo gerados pelo app e a checagem do currículo para o sistema Gupy" width="820">

A pasta [`web/`](web) tem a mesma análise em JavaScript, como aplicativo web instalável (PWA). Ele roda no próprio aparelho: o texto da vaga e do currículo não é enviado para nenhum servidor.

<img src="docs/app-celular.png" alt="Resultado no celular: 50% dos requisitos obrigatórios, com o trecho do currículo onde cada competência foi encontrada" width="300" align="right">

- **Instalar:** abra [isabel828.github.io/comparador](https://isabel828.github.io/comparador/) no Chrome do Android e toque em "Instalar" (ou no menu, "Adicionar à tela inicial"). No iPhone, no Safari: Compartilhar, "Adicionar à Tela de Início".
- **Currículo em PDF** lido no aparelho com pdf.js, e guardado para as próximas vagas (pode desligar).
- **Evidência:** para cada requisito atendido, mostra a linha do currículo onde ele aparece.
- **Como melhorar:** para cada lacuna, uma sugestão de estudo e um exemplo de frase para o currículo, para quem já tem a experiência mas não escreveu com as palavras da vaga.
- **Palavras-chave** da vaga para copiar.
- **Dados da vaga:** modalidade (remoto ou online, híbrido, presencial, com alerta quando o texto se contradiz), tipo de contrato, tipo de oportunidade (emprego, estágio, trainee, jovem aprendiz, concurso público, processo seletivo, mestrado ou doutorado, bolsa), escolaridade pedida (do fundamental ao doutorado), nível, salário (ignorando vale-refeição e outros benefícios) comparado com um valor de referência, e carga horária.
- **Vários currículos** (por exemplo: dados, desenvolvimento, suporte): o app compara a vaga com todos e mostra qual é o mais aderente.
- **Resumo profissional** para a vaga, montado só com as competências que já estão no currículo.
- **Acompanhamento de candidaturas:** situação de cada vaga (salva, me candidatei, entrevista, aprovada, recusada), data para verificar de novo e anotações. O app avisa quando há candidaturas para verificar.
- **Compartilhar:** com o app instalado no Android, a vaga pode ser enviada do navegador ou de outro app pelo botão Compartilhar.
- **Candidatar-se:** gera o currículo em PDF ajustado para a vaga (resumo da vaga no topo e as competências pedidas primeiro, com experiência, formação e projetos como estão no original), a mensagem para o recrutador e a carta de apresentação, e um treino de entrevista com perguntas tiradas dos requisitos, onde a pessoa escreve e guarda as respostas.
- **Buscar vagas e editais:** por tipo de oportunidade (CLT, PJ, freelance, estágio, trainee, jovem aprendiz, concurso público, processo seletivo, mestrado ou doutorado, bolsa), por escolaridade e por local (só remoto, todo o Brasil ou um estado e cidade), abre a busca já preenchida na Gupy, no LinkedIn, no Indeed, no Google Vagas, no InfoJobs, no Vagas.com, na Catho e, para vagas remotas, na Remotar (esses sites não têm API pública, então o app só abre a busca), mais 99Freelas e Workana para freelance e CIEE para estágio e aprendiz, com sugestões de termos tiradas dos currículos e das vagas já comparadas. A Gupy não tem busca pública para aplicativos (a API dela é para empresas), por isso a vaga escolhida volta para o app pelo botão Compartilhar.
- **O que o mercado pede:** junta todas as vagas comparadas, mostra as competências mais pedidas, quais o currículo já cobre e uma lista de prioridades de estudo pelo que mais falta.
- **Cópia de segurança** em arquivo, que se junta com a do outro aparelho sem perder nada.
- **Funciona sem internet** depois da primeira abertura.

<br clear="right">

<img src="docs/app-candidatura.png" alt="Currículo em PDF gerado pelo app, treino de entrevista e painel com o que o mercado pede" width="820">

<img src="docs/app-celular-telas.png" alt="Telas do app: entrada com vários currículos, dados da vaga e candidatura, lista de vagas com lembrete" width="820">

### IA opcional

Nos Ajustes, a pessoa escolhe o provedor e cola a própria chave: Google Gemini (com plano gratuito) ou Claude, da Anthropic (pago por uso). Com ela, a IA encontra requisitos que não estão no catálogo, sugere ajustes no currículo, escreve um resumo, a mensagem e a carta, e cria perguntas de entrevista específicas da vaga.

- A chave fica só no aparelho e não entra na cópia de segurança.
- Antes do envio, o app tira e-mail, telefone, CPF e links do texto.
- A resposta precisa vir no formato JSON esperado; fora dele, é descartada e vale o resultado por regras.
- Um requisito só conta como atendido se o trecho que a IA citou existir de fato no currículo.

## Sumário

- [Problema](#problema)
- [Como resolve](#como-resolve)
- [Tecnologias](#tecnologias)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Instalação e execução](#instalação-e-execução)
- [Regras de classificação](#regras-de-classificação)
- [Uso de IA](#uso-de-ia)
- [Decisões técnicas](#decisões-técnicas)
- [Testes automatizados](#testes-automatizados)
- [Limitações](#limitações)
- [Licença](#licença)

## Problema

- As vagas misturam requisitos obrigatórios, diferenciais, responsabilidades e benefícios no mesmo texto.
- A mesma competência aparece escrita de várias formas: "Power BI" e "PowerBI", "estatística" e "testes de hipótese", "machine learning" e "aprendizado de máquina".
- Plataformas de vagas dão uma nota de aderência sem explicar o que está faltando nem o que fazer a respeito.

## Como resolve

1. **Separa a vaga em seções** pelos títulos, em português ou inglês ("Requisitos", "Responsabilidades", "Diferenciais", "Minimum Qualifications", "Benefícios"...). Requisitos e responsabilidades viram obrigatórios, diferenciais viram desejáveis, e a apresentação da empresa e os benefícios são ignorados.
2. **Reconhece as competências** com um catálogo de 170 itens em 21 áreas (tecnologia, dados, administração e finanças, contabilidade, RH, vendas e atendimento, logística, marketing, saúde, educação, engenharia e técnico, alimentação, beleza e estética, serviços gerais, jurídico, pesquisa acadêmica e requisitos gerais), cada um com as formas de escrita mais comuns, ignorando acentos e maiúsculas.
3. **Compara com o currículo** e calcula a cobertura dos obrigatórios e dos diferenciais.
4. **Classifica a aderência**: alta (80% ou mais dos obrigatórios), média (50% a 79%) ou baixa.
5. **Monta um plano de estudo** com uma sugestão prática para cada competência que falta, primeiro as obrigatórias.

Exemplo com os arquivos fictícios de [`exemplos/`](exemplos):

```
Aderência média: 50% dos requisitos obrigatórios (classificação por regras)
Obrigatórios que você tem: Python, SQL, pandas, Power BI
Obrigatórios que faltam:   Estatística, Storytelling com dados, Comunicação, Indicadores de negócio
Diferenciais que você tem: Git
Diferenciais que faltam:   Nuvem, Inglês
```

## Tecnologias

| Tecnologia | Uso |
|---|---|
| Python | Extração, comparação e regras |
| Streamlit | Interface web em Python |
| JavaScript, HTML e CSS | Aplicativo para celular (PWA), sem servidor |
| Google Gemini, Groq, OpenRouter, ChatGPT ou Claude (opcional) | Requisitos fora do catálogo, textos, perguntas e avaliação de entrevista, tradução para o inglês, com a chave da própria pessoa |
| pdf.js | Leitura do PDF no aparelho |
| Tesseract.js | Leitura de currículo escaneado ou foto, no aparelho |
| jsPDF | Currículo ajustado em PDF, gerado no aparelho |
| pypdf | Leitura do currículo em PDF |
| API compatível com OpenAI | Classificação opcional dos requisitos por IA |
| pytest, node:test e GitHub Actions | Testes a cada envio |

## Estrutura do projeto

```
comparador-vaga-curriculo/
├── comparador/
│   ├── catalogo.json     # Competências, padrões de escrita, sugestão de estudo e exemplo de frase
│   ├── habilidades.py    # Carrega o catálogo
│   ├── analise.py        # Separação da vaga em seções, extração e comparação
│   ├── llm.py            # Classificação por IA com validação e regras de reserva
│   └── __main__.py       # Uso pelo terminal
├── app.py                # Interface web em Python
├── web/                  # Aplicativo para celular
│   ├── motor.js          # Mesma lógica de analise.py, dados da vaga e resumo
│   ├── ia.js             # IA opcional com validação da resposta
│   ├── pdf.js            # Os 7 modelos de currículo em PDF e o estilo escolhido
│   ├── docx.js           # Currículo e carta em Word, montados no navegador
│   ├── guiado.js         # Currículo montado por partes
│   ├── revisao.js        # Revisão item por item do currículo
│   ├── propostas.js      # Comparação CLT x PJ com as tabelas de 2026
│   ├── perfilteste.js    # Teste rápido do jeito de trabalhar
│   ├── lerlink.js        # Leitura da vaga a partir do link
│   ├── fontes/           # Lato e Crimson Text (licença OFL), só com os caracteres usados
│   ├── confianca.js      # Sinais de golpe e consulta do CNPJ (BrasilAPI)
│   ├── ats.js            # Sistema da vaga, checagem do currículo, vagas semelhantes
│   ├── extras.js         # Lembretes e agenda, painel da busca, treino de entrevista, LinkedIn, frases e cópias
│   ├── textos.js         # Mensagem, carta, entrevista, painel do mercado, busca e currículo ajustado
│   ├── candidatura.js    # Respostas de formulário, pretensão, mensagens, revisor e idioma da vaga
│   ├── base.js           # Armazenamento no aparelho, ajustes e ajudantes de tela
│   ├── perfil.js         # Tendência do mercado, termos do robô, LinkedIn e frases de conquista
│   ├── simulado.js       # Simulado de entrevista por voz
│   ├── diagnostico.js    # Por que não me chamaram: vagas que chamaram x sem resposta
│   ├── assistente.js     # Candidatura passo a passo e ajuste do currículo com IA
│   ├── boasvindas.js     # Primeiro acesso: nome, área, nível, onde trabalhar e currículo
│   ├── app.js            # Telas, leitura de PDF, histórico e ferramentas da candidatura
│   ├── sw.js             # Funcionamento sem internet
│   └── testes/           # Testes do motor, comparando com a versão em Python
├── exemplos/             # Vaga e currículo fictícios
├── testes/               # Testes automatizados
├── testes_navegador/     # Fluxos do app no Chromium, nos temas claro e escuro, com checagem de acessibilidade
└── docs/
```

## Instalação e execução

```bash
git clone https://github.com/Isabel828/comparador-vaga-curriculo.git
cd comparador-vaga-curriculo
pip install -r requirements.txt
```

Interface web:

```bash
streamlit run app.py
```

Terminal:

```bash
python -m comparador exemplos/vaga_analista_dados.txt exemplos/curriculo_exemplo.txt
```

Aplicativo para celular, no computador:

```bash
cd web
python -m http.server 8000
```

e abra http://localhost:8000.

## Regras de classificação

| Situação | Tratamento |
|---|---|
| Texto antes de qualquer título | Obrigatório |
| Seções "Requisitos", "Qualificações", "Responsabilidades", "O que buscamos", "Requirements", "Minimum Qualifications" | Obrigatório |
| Seções "Diferenciais", "Desejável", "Será um diferencial", "Nice to have", "Preferred Qualifications" | Desejável |
| Seções "Sobre a empresa", "Sobre nós", "About us" | Ignoradas, sem encerrar a leitura da vaga |
| Seções "Benefícios", "Remuneração", "Informações adicionais", "Etapas do processo" | Ignoradas |
| Competência citada como obrigatória e também como diferencial | Conta só como obrigatória |
| Vaga sem nenhum título, ou com títulos que não trouxeram competências | Todo o texto vale como obrigatório |
| Nenhuma competência do catálogo na vaga | A tela avisa, em vez de mostrar uma cobertura de 100% |

## Uso de IA

Com uma chave de API no ambiente (`LLM_CHAVE`, veja [`.env.example`](.env.example)), um modelo de linguagem classifica os requisitos da vaga. A resposta passa por validação antes de ser usada:

- precisa ser JSON com as listas `obrigatorios` e `desejaveis`;
- nomes fora do catálogo são descartados;
- se a resposta vier vazia, fora do formato, ou a API falhar, o sistema usa as regras.

A tela sempre informa se a classificação veio da IA ou das regras.

## Decisões técnicas

| Decisão | Motivo |
|---|---|
| Catálogo fechado de competências | Resultado explicável e testável; a IA só escolhe entre nomes conhecidos |
| Regras como padrão e IA como opção | Funciona sem custo e sem internet; a IA melhora casos com texto ambíguo |
| Comparação sem acentos e em minúsculas | "Estatística" e "estatistica" contam como a mesma competência |
| Sugestão de estudo junto da lacuna | A saída responde "o que faço agora?", não só dá uma nota |
| Um catálogo em JSON para Python e JavaScript | As duas versões dão o mesmo resultado; um teste falha se os dois arquivos ficarem diferentes |
| Análise no aparelho, sem servidor | Currículo tem dados pessoais; nada sai do celular, e o app é publicado de graça |

## Testes automatizados

```bash
python -m pytest
node --test web/testes/*.test.mjs

# no navegador (o GitHub Actions roda sozinho a cada envio)
npm install --no-save axe-core@4
pip install playwright && python -m playwright install chromium
python -m pytest testes_navegador
```

Os 16 testes em Python cobrem: vagas de outras áreas (enfermagem, administrativo, mestrado), requisitos escritos na mesma linha do título ("Requisitos: SQL e Python"), variações de escrita, Java x JavaScript, separação das seções da vaga, requisitos da vaga de exemplo, vaga sem títulos, vaga que começa apresentando a empresa, vaga em inglês, títulos desconhecidos, vaga sem competências conhecidas, cobertura e plano de estudo, validação da resposta da IA (formato certo, nomes inventados e formato errado) e uso das regras quando a IA falha.

Os 121 testes do aplicativo conferem que o motor em JavaScript dá o mesmo resultado que o Python na vaga de exemplo, a evidência do currículo, o plano com exemplo de frase, vagas em português e inglês, vaga sem competências conhecidas, o catálogo igual nas duas versões, a leitura de modalidade, nível, salário e carga horária, a comparação com o salário de referência, o resumo sem competências que o currículo não mostra, a remoção de contatos antes da IA, a recusa de trechos que a IA inventou, a mensagem e a carta sem competências que o currículo não tem, as perguntas de entrevista, a soma do painel do mercado, os links de busca por contrato e local, a leitura do tipo de contrato, a montagem do currículo ajustado, a identificação do sistema da vaga, a checagem para ATS, a semelhança entre vagas com o resumo reaproveitado a separação de várias vagas coladas juntas a leitura de cargo, empresa e data nas experiências para os modelos de PDF, as cores e limites do estilo, os títulos em inglês a ordem das vagas do dia pelo currículo mais aderente, a escolaridade e o tipo de oportunidade da vaga, a busca de editais, os sinais de golpe, a validação e consulta do CNPJ o uso dos requisitos lidos pela IA do robô, os lembretes e o arquivo de agenda, o painel da busca, a avaliação das respostas de entrevista, a comparação do perfil do LinkedIn, a montagem das frases de conquista, a recusa de sugestões da IA com números inventados a junção de cópias de dois aparelhos, a detecção de vaga em inglês, a tradução do currículo sem números novos, a leitura de datas em inglês e espanhol no PDF, as respostas de formulário, a faixa de pretensão salarial, as mensagens de acompanhamento, o revisor do currículo, o idioma da vaga, a sugestão de termos para o robô, a tendência do mercado a nota das vagas do dia sem 100% falso em vagas de outras áreas a análise das candidaturas sem resposta (separação dos grupos, mínimo de candidaturas e fatores que mais pesaram), a volta dos contatos e a recusa de competência inventada no ajuste com IA a inserção das frases na seção certa do currículo a busca inicial montada a partir do perfil do primeiro acesso a leitura de e-mail, WhatsApp, link e assunto no texto da vaga, o arquivo Word do currículo e da carta (zip, CRC e conteúdo), a carta com o nome da empresa, a conferência da carta, a recusa de carta da IA com número inventado as competências de vagas fora da tecnologia sem confundir termos genéricos, a correção dos títulos, da formatação e do resumo, a linha de experiência contada pela pessoa e a busca para outra cidade, o estado todo ou o Brasil com o tipo de contrato, o cancelamento de um pedido à IA sem tentar a reserva o reconhecimento da InHire, com inscrição sem conta, o currículo montado por partes, a pergunta de retorno depois de 15 dias e o texto para o perfil das plataformas, a retirada das competências que a pessoa não tem, o agrupamento do que falta por área o ajuste com fatos confirmados pela pessoa e os links de estágio e aprendizagem (CIEE, IEL, Super Estágios, Nube, Agiel, Senac e Sistema S) e as fontes do Maranhão (SINE pela SETRES, FAPEMA, SECTI e Radar Vagas SLZ), a Empregare usada pelo Sicoob, a troca por verbo de ação no passado item por item, o INSS e o Imposto de Renda de 2026 com o redutor, a comparação CLT x PJ com o valor para empatar, o modo estágio e primeiro emprego (ordem das seções, perguntas e filtro de vagas), a linha do tempo da candidatura, o preparo para a entrevista, os dados de contato para formulários, o teste rápido de perfil, a cultura e os benefícios da vaga, as vagas remotas que aceitam o Brasil, o salário do cartão, os portais de carreira e as competências de design e marketing, e a leitura da vaga pelo link (limpeza da página, página de login e mensagens de erro).

Os 72 testes no navegador abrem o app no Chromium, nos temas claro e escuro e sem internet, e percorrem o primeiro acesso, a comparação, a candidatura com lembretes e arquivo de agenda, as ferramentas (formulário, mensagem, treino e simulado de entrevista), a candidatura passo a passo (também por e-mail e WhatsApp, com a carta no corpo do e-mail), o currículo e a carta em Word, a leitura de currículo enviado como foto, o "Tenho essa experiência", as correções do cartão de formato, o primeiro acesso para outra cidade com tipo de contrato, o ajuste com IA que mostra o tempo, cancela e deixa tentar de novo, a vaga da InHire com inscrição sem conta, o currículo montado por partes, a pergunta "A empresa respondeu?", o favorito que manda a vaga para o app, o texto para o perfil da Gupy, o aviso de vagas novas pelo ntfy, a revisão item por item com resultado acrescentado, a comparação de proposta CLT x PJ, o filtro "Sem experiência" com o currículo e as perguntas de iniciante, a vaga puxada pelo link, os botões de tipo de vaga sem termo digitado, o aviso que abre direto na vaga, o botão Enviar no WhatsApp, o modo "Só testar", o preparo para a entrevista com o teste de perfil e a linha do tempo, os dados rápidos do formulário, o modelo Destaque com as dicas do sistema da vaga, o filtro de remotas que aceitam o Brasil, a lista "Adicionar habilidades" com sugestão de frase, a permissão para competência nova da IA, as frases colocadas no currículo, o painel, a análise das candidaturas sem resposta, o LinkedIn, as frases, o revisor, o tema e a cópia de segurança, conferindo que não há erro na página nem violação de acessibilidade WCAG A e AA (axe).

## Limitações

- Reconhece só as competências do catálogo; uma tecnologia fora dele não aparece.
- Não avalia nível (júnior, pleno) nem anos de experiência.
- Ter a palavra no currículo não significa domínio: o resultado é um ponto de partida, não um veredito.
- PDFs escaneados como imagem não têm texto para extrair.
- A leitura de salário e modalidade depende de como a vaga foi escrita; o app avisa quando o texto se contradiz, mas vale conferir na plataforma.
- O app não envia candidaturas sozinho: cada envio passa pela pessoa, no site da vaga.
- O exemplo de frase é um modelo: só deve ir para o currículo o que a pessoa realmente fez.

## Licença

Código sob a licença MIT. As fontes Lato e Crimson Text estão sob a SIL Open Font License (arquivos em `web/fontes/`). A vaga e o currículo de exemplo são fictícios.

## Autora

**Isabel Conceição Sousa** · [LinkedIn](https://www.linkedin.com/in/isabel-sousa-49b588197/) · [GitHub](https://github.com/Isabel828) · [Portfólio](https://isabel828.github.io)
