/** Conteúdo do Meu Mapa: dimensões, perguntas e orientações. Linguagem simples, sem termos clínicos. */

export type CompetencyId =
  | 'execucao' | 'lideranca' | 'comunicacao' | 'analise' | 'estrategia' | 'vendas'
  | 'negociacao' | 'planejamento' | 'organizacao' | 'decisao' | 'consistencia' | 'delegacao';
export type BlockId =
  | 'procrastinacao' | 'medo_errar' | 'exposicao' | 'merecimento' | 'cobrar_valor'
  | 'autocobranca' | 'relacoes' | 'comecar_terminar';
export type DimensionId = CompetencyId | BlockId;

export interface Help { explicacao: string; exemplo: string; orientacao: string }

export interface Dimension {
  id: DimensionId;
  label: string;
  kind: 'competencia' | 'bloqueio';
  /** Ação prática sugerida quando esta dimensão vira prioridade */
  acao: string;
  /** Oportunidade quando é uma força */
  oportunidade?: string;
  /** GUT: urgência e tendência de piorar (1 a 5) */
  urgencia: number;
  tendencia: number;
}

export const DIMENSIONS: Record<DimensionId, Dimension> = {
  execucao: { id: 'execucao', label: 'Execução', kind: 'competencia', urgencia: 5, tendencia: 4, acao: 'Escolha uma única tarefa importante e conclua hoje, antes de qualquer outra.', oportunidade: 'Assumir entregas que outras pessoas deixam paradas.' },
  lideranca: { id: 'lideranca', label: 'Liderança', kind: 'competencia', urgencia: 3, tendencia: 3, acao: 'Converse 15 minutos com alguém da sua equipe sobre o que ela precisa para render mais.', oportunidade: 'Conduzir pessoas em um projeto maior.' },
  comunicacao: { id: 'comunicacao', label: 'Comunicação', kind: 'competencia', urgencia: 4, tendencia: 3, acao: 'Antes da próxima conversa importante, escreva em 3 frases o que você quer que a pessoa entenda.', oportunidade: 'Apresentar suas ideias e atrair parceiros e clientes.' },
  analise: { id: 'analise', label: 'Análise', kind: 'competencia', urgencia: 2, tendencia: 3, acao: 'Antes de decidir algo hoje, liste 2 dados concretos que confirmam sua escolha.', oportunidade: 'Encontrar padrões e oportunidades que outros não veem.' },
  estrategia: { id: 'estrategia', label: 'Estratégia', kind: 'competencia', urgencia: 3, tendencia: 4, acao: 'Escreva aonde quer chegar em 90 dias e os 3 caminhos possíveis para isso.', oportunidade: 'Planejar crescimento de médio e longo prazo.' },
  vendas: { id: 'vendas', label: 'Vendas', kind: 'competencia', urgencia: 5, tendencia: 4, acao: 'Faça hoje 3 contatos com pessoas que podem se beneficiar do que você oferece.', oportunidade: 'Aumentar faturamento com mais conversas comerciais.' },
  negociacao: { id: 'negociacao', label: 'Negociação', kind: 'competencia', urgencia: 4, tendencia: 3, acao: 'Na próxima negociação, defina antes o mínimo que você aceita e não ceda abaixo dele.', oportunidade: 'Fechar acordos melhores para você e para o outro lado.' },
  planejamento: { id: 'planejamento', label: 'Planejamento', kind: 'competencia', urgencia: 4, tendencia: 4, acao: 'Reserve 15 minutos no fim do dia para definir as 3 tarefas de amanhã.', oportunidade: 'Transformar objetivos grandes em etapas claras.' },
  organizacao: { id: 'organizacao', label: 'Organização', kind: 'competencia', urgencia: 3, tendencia: 3, acao: 'Coloque todas as suas pendências em uma única lista hoje.', oportunidade: 'Dar conta de mais coisas com menos esforço.' },
  decisao: { id: 'decisao', label: 'Tomada de decisão', kind: 'competencia', urgencia: 4, tendencia: 4, acao: 'Escolha uma decisão que está adiando e dê a si mesmo um prazo de 24 horas para tomá-la.', oportunidade: 'Destravar projetos que dependem de você.' },
  consistencia: { id: 'consistencia', label: 'Consistência', kind: 'competencia', urgencia: 4, tendencia: 5, acao: 'Escolha um hábito pequeno (10 minutos) e faça todos os dias desta semana.', oportunidade: 'Colher resultados que só aparecem com constância.' },
  delegacao: { id: 'delegacao', label: 'Delegação', kind: 'competencia', urgencia: 3, tendencia: 4, acao: 'Escolha uma tarefa que só você faz hoje e ensine alguém a fazê-la.', oportunidade: 'Ganhar tempo para o que só você pode fazer.' },
  procrastinacao: { id: 'procrastinacao', label: 'Adiar o que é importante', kind: 'bloqueio', urgencia: 5, tendencia: 5, acao: 'Comece a tarefa que está adiando por apenas 10 minutos. Só isso.' },
  medo_errar: { id: 'medo_errar', label: 'Medo de errar', kind: 'bloqueio', urgencia: 4, tendencia: 4, acao: 'Entregue algo "bom o suficiente" hoje, sem a revisão extra.' },
  exposicao: { id: 'exposicao', label: 'Receio de se expor', kind: 'bloqueio', urgencia: 4, tendencia: 3, acao: 'Compartilhe uma ideia ou trabalho seu com uma pessoa nova esta semana.' },
  merecimento: { id: 'merecimento', label: 'Sensação de não merecer', kind: 'bloqueio', urgencia: 3, tendencia: 4, acao: 'Escreva 3 conquistas suas e o que você fez para chegar a cada uma.' },
  cobrar_valor: { id: 'cobrar_valor', label: 'Dificuldade de cobrar o valor justo', kind: 'bloqueio', urgencia: 5, tendencia: 4, acao: 'Revise seu preço e apresente o valor cheio na próxima proposta, sem desconto antecipado.' },
  autocobranca: { id: 'autocobranca', label: 'Cobrança excessiva consigo', kind: 'bloqueio', urgencia: 3, tendencia: 4, acao: 'No fim do dia, anote uma coisa que deu certo antes de pensar no que faltou.' },
  relacoes: { id: 'relacoes', label: 'Padrões repetidos nas relações', kind: 'bloqueio', urgencia: 3, tendencia: 3, acao: 'Na próxima tensão com alguém, diga o que você precisa em vez de esperar que a pessoa adivinhe.' },
  comecar_terminar: { id: 'comecar_terminar', label: 'Dificuldade de começar ou terminar', kind: 'bloqueio', urgencia: 5, tendencia: 5, acao: 'Escolha um projeto parado e defina qual é o próximo passo concreto dele.' },
};

export const SCALE = [
  { value: 1, label: 'Nunca' },
  { value: 2, label: 'Raramente' },
  { value: 3, label: 'Às vezes' },
  { value: 4, label: 'Frequentemente' },
  { value: 5, label: 'Sempre' },
];

export interface ScaleQuestion { id: string; type: 'scale'; dim: DimensionId; texto: string; help: Help }
export interface OpenQuestion { id: string; type: 'open'; tema: 'recursos' | 'crencas' | 'oportunidades' | 'projetos' | 'valor' | 'relacoes'; texto: string; help: Help }
export type Question = ScaleQuestion | OpenQuestion;

const ESCALA = 'Pense no seu dia a dia nos últimos meses, não em como gostaria de ser. Não existe resposta certa.';
const s = (id: string, dim: DimensionId, texto: string, explicacao: string, exemplo: string): ScaleQuestion =>
  ({ id, type: 'scale', dim, texto, help: { explicacao, exemplo, orientacao: ESCALA } });
const o = (id: string, tema: OpenQuestion['tema'], texto: string, explicacao: string, exemplo: string, orientacao: string): OpenQuestion =>
  ({ id, type: 'open', tema, texto, help: { explicacao, exemplo, orientacao } });

export const QUESTIONS: Question[] = [
  s('q1', 'execucao', 'Quando decido fazer algo, eu coloco em prática no mesmo dia ou no dia seguinte.', 'Mostra o quanto suas decisões viram ação.', 'Decidiu ligar para um cliente na segunda e ligou na segunda mesmo.'),
  s('q2', 'procrastinacao', 'Deixo para depois tarefas importantes, mesmo tendo tempo para fazê-las.', 'Ajuda a perceber se o adiamento atrapalha seus resultados.', 'Sabe que precisa enviar uma proposta, mas arruma o e-mail, responde mensagens e a proposta fica para amanhã.'),
  s('q3', 'planejamento', 'Começo a semana sabendo quais são as tarefas mais importantes.', 'Mostra se você planeja antes de agir.', 'No domingo à noite você já sabe as 3 prioridades da semana.'),
  s('q4', 'comunicacao', 'Consigo explicar uma ideia de forma que a outra pessoa entenda na primeira vez.', 'Avalia a clareza da sua comunicação.', 'Explica um novo processo à equipe e ninguém precisa perguntar de novo.'),
  s('q5', 'medo_errar', 'Reviso tanto um trabalho que ele demora a ser entregue.', 'Ajuda a ver se o medo de errar atrasa entregas.', 'Uma apresentação pronta há dias ainda não foi enviada porque "falta ajustar".'),
  s('q6', 'lideranca', 'As pessoas ao meu redor me procuram para saber que caminho seguir.', 'Mostra se você é visto como referência.', 'Em uma reunião sem rumo, os colegas olham para você esperando uma direção.'),
  s('q7', 'vendas', 'Me sinto à vontade para oferecer meu produto ou serviço a alguém.', 'Avalia seu conforto em vender.', 'Em um evento, você conta o que faz e oferece uma conversa sem constrangimento.'),
  s('q8', 'cobrar_valor', 'Dou desconto antes mesmo de o cliente pedir.', 'Mostra se você reduz o seu valor por receio.', 'Ao passar o orçamento, já diz "mas posso fazer um preço melhor".'),
  s('q9', 'analise', 'Antes de decidir, busco dados ou fatos, não só a minha impressão.', 'Avalia se você analisa antes de agir.', 'Antes de contratar um fornecedor, compara 3 orçamentos e avaliações.'),
  s('q10', 'consistencia', 'Mantenho um hábito novo por mais de um mês.', 'Mostra sua capacidade de manter a constância.', 'Começou a caminhar 3 vezes por semana e continuou depois de 6 semanas.'),
  s('q11', 'comecar_terminar', 'Tenho projetos começados que ficaram pela metade.', 'Ajuda a identificar dificuldade de concluir.', 'Um curso pela metade, um site que nunca foi ao ar, um livro parado no capítulo 3.'),
  s('q12', 'delegacao', 'Passo tarefas para outras pessoas e confio no resultado.', 'Avalia se você consegue delegar.', 'Pede para alguém montar a planilha de custos e não refaz tudo depois.'),
  s('q13', 'estrategia', 'Penso em onde quero estar daqui a um ano e ajo pensando nisso.', 'Mostra se você tem visão de longo prazo.', 'Recusa um trabalho que paga bem hoje porque não leva você aonde quer chegar.'),
  s('q14', 'exposicao', 'Evito aparecer, falar em público ou mostrar meu trabalho.', 'Ajuda a perceber receio de exposição.', 'Tem conteúdo pronto para as redes sociais, mas nunca publica.'),
  s('q15', 'decisao', 'Tomo decisões importantes sem ficar adiando por semanas.', 'Avalia a agilidade nas decisões.', 'Precisa escolher entre dois fornecedores e decide em dois dias.'),
  s('q16', 'organizacao', 'Encontro com facilidade o que preciso: arquivos, contatos, compromissos.', 'Mostra seu nível de organização.', 'Um cliente pede um contrato antigo e você acha em um minuto.'),
  s('q17', 'merecimento', 'Quando algo dá muito certo, sinto que foi sorte e não mérito meu.', 'Ajuda a perceber se você reconhece suas conquistas.', 'Fecha um grande contrato e pensa "dei sorte, o cliente estava de bom humor".'),
  s('q18', 'negociacao', 'Em uma negociação, consigo defender o que é bom para mim sem estragar a relação.', 'Avalia sua habilidade de negociar.', 'Consegue um prazo de pagamento melhor com o fornecedor e a relação continua boa.'),
  s('q19', 'autocobranca', 'Me cobro tanto que raramente fico satisfeito com o que fiz.', 'Ajuda a perceber se a cobrança pesa demais.', 'Bateu 90% da meta e só consegue pensar nos 10% que faltaram.'),
  s('q20', 'execucao', 'Termino o dia tendo feito o que era mais importante, e não só o urgente.', 'Mostra se suas ações estão alinhadas com prioridades.', 'Mesmo com muitas mensagens, você fez a tarefa principal do dia.'),
  s('q21', 'relacoes', 'Me vejo repetindo os mesmos conflitos com pessoas diferentes.', 'Ajuda a perceber padrões nas relações.', 'Em empregos diferentes, sempre termina se sentindo injustiçado pelo chefe.'),
  s('q22', 'comunicacao', 'Digo o que penso, mesmo quando é uma conversa difícil.', 'Avalia sua capacidade de ter conversas difíceis.', 'Fala para um sócio que algo não está funcionando, em vez de guardar.'),
  s('q23', 'vendas', 'Faço contatos comerciais com frequência, mesmo sem ninguém me cobrar.', 'Mostra se a venda faz parte da sua rotina.', 'Toda semana você reserva um tempo para falar com possíveis clientes.'),
  s('q24', 'procrastinacao', 'Espero o "momento certo" ou a motivação aparecer para começar algo.', 'Ajuda a ver se você depende de motivação para agir.', 'Quer começar a gravar vídeos, mas espera ter o equipamento perfeito.'),
  s('q25', 'planejamento', 'Divido objetivos grandes em etapas menores com prazos.', 'Avalia se você transforma metas em passos.', 'Para abrir uma loja, define: mês 1 ponto, mês 2 reforma, mês 3 estoque.'),
  s('q26', 'lideranca', 'Consigo motivar outras pessoas a darem o melhor delas.', 'Mostra sua capacidade de inspirar.', 'Sua equipe topa ficar mais tempo em um projeto porque acredita nele.'),
  s('q27', 'cobrar_valor', 'Sinto desconforto na hora de cobrar alguém que me deve.', 'Ajuda a ver se cobrar é difícil para você.', 'Um cliente atrasou o pagamento há um mês e você ainda não lembrou a ele.'),
  s('q28', 'analise', 'Paro para entender por que algo deu errado antes de tentar de novo.', 'Avalia se você aprende com os resultados.', 'Uma campanha não vendeu e você analisa o que aconteceu antes da próxima.'),
  s('q29', 'consistencia', 'Continuo fazendo o que combinei comigo mesmo, mesmo nos dias sem vontade.', 'Mostra se a disciplina vence o humor do dia.', 'Estava cansado, mas fez os 20 minutos de estudo combinados.'),
  s('q30', 'delegacao', 'Acho que, se eu não fizer, ninguém vai fazer direito.', 'Ajuda a perceber centralização.', 'Revisa todo e-mail que a equipe envia antes de sair.'),
  s('q31', 'medo_errar', 'Deixo de tentar algo novo por medo de não dar certo.', 'Ajuda a ver se o medo de falhar limita suas escolhas.', 'Tem a ideia de um novo serviço, mas não testa porque "e se ninguém comprar?".'),
  s('q32', 'estrategia', 'Sei claramente o que diferencia meu trabalho dos outros.', 'Avalia a clareza sobre seu diferencial.', 'Consegue dizer em uma frase por que um cliente deveria escolher você.'),
  s('q33', 'decisao', 'Depois de decidir, sigo em frente sem ficar me perguntando se errei.', 'Mostra segurança após decidir.', 'Escolheu um caminho e não passou a semana remoendo a outra opção.'),
  s('q34', 'comecar_terminar', 'Tenho dificuldade de dar o primeiro passo em projetos novos.', 'Ajuda a ver se começar é o ponto difícil.', 'Há meses quer abrir um perfil profissional, mas nem criou a conta.'),
  o('q35', 'recursos', 'Quais recursos você já tem e que podem ajudar no seu crescimento?', 'Recursos são tudo aquilo que você já tem: conhecimentos, experiências, contatos, ferramentas, tempo, dinheiro.', '"Tenho 10 anos de experiência em vendas, uma boa rede de contatos no setor e um carro que me permite visitar clientes."', 'Liste o que vier à cabeça, mesmo que pareça pequeno.'),
  o('q36', 'crencas', 'Que frase você costuma dizer a si mesmo quando algo fica difícil?', 'Essas frases mostram crenças: ideias que guiam suas escolhas sem você perceber.', '"Isso não é para mim", "Eu sempre começo e não termino", "Dinheiro é difícil de ganhar".', 'Escreva a frase do jeito que ela aparece na sua cabeça, sem filtrar.'),
  o('q37', 'projetos', 'Conte sobre um projeto que você começou e não terminou. O que aconteceu?', 'Ajuda a entender o que costuma interromper seus projetos.', '"Comecei um curso de inglês, fui bem nas primeiras semanas, mas quando o trabalho apertou parei e não voltei."', 'Fale do momento em que parou e do que sentiu.'),
  o('q38', 'valor', 'Se você cobrasse o valor justo pelo seu trabalho, o que mudaria na sua vida?', 'Ajuda a perceber sua relação com o próprio valor.', '"Eu teria tempo para descansar, poderia contratar ajuda e não precisaria aceitar todos os clientes."', 'Imagine em detalhes e escreva o que vier.'),
  o('q39', 'relacoes', 'Que situação com outras pessoas costuma tirar sua energia?', 'Algumas relações repetem padrões que drenam energia.', '"Quando alguém me pede um favor, eu aceito mesmo sem tempo e depois fico irritado comigo."', 'Descreva uma situação real e recente.'),
  o('q40', 'oportunidades', 'Que oportunidade você enxerga hoje, mas ainda não aproveitou?', 'Oportunidades são portas abertas: no mercado, nas pessoas ao redor ou em algo que você já sabe fazer.', '"Muitos clientes me pedem consultoria, mas eu só vendo o produto."', 'Pense no que as pessoas já pedem a você ou no que vê faltando no seu mercado.'),
];

export const STORY_PROMPTS = [
  { id: 'inicio', titulo: 'De onde você vem', pergunta: 'Como foi sua trajetória até aqui? Que momentos marcaram sua vida?', exemplo: 'Cresci no interior, comecei a trabalhar aos 16 numa loja do meu tio e foi ali que descobri que gosto de atender pessoas.' },
  { id: 'conquistas', titulo: 'Conquistas', pergunta: 'Do que você mais se orgulha?', exemplo: 'Abri meu próprio negócio sem ajuda e hoje ele sustenta minha família.' },
  { id: 'dificuldades', titulo: 'Dificuldades', pergunta: 'Que desafios você enfrentou? Algum projeto ficou pelo caminho?', exemplo: 'Tentei abrir uma segunda unidade em 2021, mas desisti no meio por medo de perder dinheiro.' },
  { id: 'relacoes', titulo: 'Relacionamentos', pergunta: 'Quem foi importante na sua caminhada? Que relações ajudam ou atrapalham?', exemplo: 'Minha esposa sempre me incentivou. Já com meu antigo sócio eu sentia que precisava provar meu valor o tempo todo.' },
  { id: 'objetivos', titulo: 'Objetivos', pergunta: 'Aonde você quer chegar?', exemplo: 'Quero ter uma empresa que funcione sem mim todos os dias e tempo para meus filhos.' },
  { id: 'impedimentos', titulo: 'O que impede', pergunta: 'O que sente que está impedindo seu crescimento hoje?', exemplo: 'Acho que tenho medo de cobrar mais caro e perder clientes.' },
] as const;
