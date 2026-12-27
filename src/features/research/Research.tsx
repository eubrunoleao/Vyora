import { AlertTriangle, BookOpen, ExternalLink, FlaskConical, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../shared/PageHeader';
import { Badge, Card, SectionHeader } from '../../components/ui/primitives';

type Grade = 'A' | 'B' | 'C' | 'D';

interface Source {
  label: string;
  url: string;
}

interface Finding {
  text: string;
  grade: Grade;
  source?: Source;
}

interface Topic {
  tag: string;
  title: string;
  findings: Finding[];
}

const GRADE_LABEL: Record<Grade, string> = {
  A: 'Evidência forte',
  B: 'Evidência moderada',
  C: 'Evidência limitada',
  D: 'Insuficiente',
};

const GRADE_TONE: Record<Grade, 'green' | 'purple' | 'amber' | 'neutral'> = {
  A: 'green',
  B: 'purple',
  C: 'amber',
  D: 'neutral',
};

const pubmed = (pmid: string): Source => ({
  label: `PubMed ${pmid}`,
  url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
});

const TOPICS: Topic[] = [
  /* ==================================================== JOELHO (mantido) */
  {
    tag: 'Joelho · LCA',
    title: 'Ruptura de LCA e pré-reabilitação',
    findings: [
      {
        text: 'A pré-reabilitação parece segura e pode melhorar força de quadríceps e função autorreferida antes da reconstrução. Os componentes ideais ainda não estão definidos.',
        grade: 'B',
        source: pubmed('33112865'),
      },
      {
        text: 'Déficits de força do quadríceps persistem após a cirurgia: mais de 10% contra o outro lado e cerca de 20% contra pessoas não lesionadas em 1 ano, com pouca melhora depois.',
        grade: 'A',
        source: pubmed('39389762'),
      },
      {
        text: 'A inibição muscular artrogênica limita a recuperação. NMES tem evidência de certeza moderada para força de quadríceps.',
        grade: 'B',
        source: pubmed('35768181'),
      },
      {
        text: 'Sem cirurgia registrada, a decisão entre reabilitação e reconstrução é individual. Metanálise de baixa certeza não encontrou diferença nas taxas de retorno ao esporte, o que não decide o seu caso.',
        grade: 'C',
        source: pubmed('40603829'),
      },
    ],
  },
  {
    tag: 'Joelho · Menisco',
    title: 'Lesão meniscal',
    findings: [
      {
        text: 'Para lesões degenerativas, exercício é primeira linha e a meniscectomia parcial não mostrou benefício adicional em 5 anos.',
        grade: 'A',
        source: pubmed('35238404'),
      },
      {
        text: 'Em lesões agudas, o reparo meniscal associou-se a menor progressão para osteoartrite que a meniscectomia parcial, sem diferença em desfechos relatados ou falhas.',
        grade: 'B',
        source: pubmed('37812251'),
      },
      {
        text: 'A reabilitação pós-meniscoscopia deve ser baseada em critérios; após reparo, combina tempo e critérios, segundo consenso ESSKA-AOSSM-AASPT.',
        grade: 'B',
        source: pubmed('40353298'),
      },
      {
        text: 'Não há ensaios dedicados de pré-operatório para menisco. Qualquer protocolo específico seria extrapolação.',
        grade: 'D',
      },
    ],
  },
  /* ==================================================== DESEMPENO E MUSCULAÇÃO */
  {
    tag: 'Desempenho · Volume',
    title: 'Volume semanal e hipertrofia',
    findings: [
      {
        text: 'Existe uma relação dose-resposta: cada série semanal adicional por grupo muscular aumenta a hipertrofia, com retornos decrescentes.',
        grade: 'A',
        source: pubmed('27433992'),
      },
      {
        text: 'Volumes baixos (ate 4 series semanais por grupo muscular) ja geram ganhos substanciais; volumes proximos a 10 parecem maximizar o crescimento muscular.',
        grade: 'A',
        source: pubmed('30153194'),
      },
      {
        text: 'A forca maxima responde menos ao volume que a hipertrofia: homens treinados ganharam forca similar com 1, 3 ou 5 series por exercicio em 8 semanas.',
        grade: 'B',
        source: pubmed('30153194'),
      },
    ],
  },
  {
    tag: 'Desempenho · Series',
    title: 'Multiplas series vs serie unica',
    findings: [
      {
        text: 'Multiplas series por exercicio produzem efeito de hipertrofia cerca de 40% maior que uma unica serie, em treinados e nao treinados.',
        grade: 'A',
        source: pubmed('20300012'),
      },
      {
        text: '2 a 3 series por exercicio superam 1 serie; 4 a 6 tendem a ser semelhantes a 2 a 3, mas os dados acima disso sao escassos.',
        grade: 'B',
        source: pubmed('20300012'),
      },
    ],
  },
  {
    tag: 'Desempenho · Frequencia',
    title: 'Frequencia semanal por grupo muscular',
    findings: [
      {
        text: 'Quando o volume e igualado, a frequencia nao afeta significativamente a hipertrofia: treinar um musculo 1x ou 3x por semana deu resultados similares.',
        grade: 'A',
        source: pubmed('30558493'),
      },
      {
        text: 'Em estudos nao equalizados por volume, maior frequencia favoreceu modestamente a hipertrofia; treinar cada grupo muscular pelo menos 2x por semana e superior a 1x.',
        grade: 'A',
        source: pubmed('27102172'),
      },
    ],
  },
  {
    tag: 'Desempenho · Intensidade',
    title: 'Baixa vs alta carga',
    findings: [
      {
        text: 'Faixas amplas de repeticoes (baixa e alta carga) produzem hipertrofia similar quando levadas perto da falha; a forca maxima melhora mais com cargas altas.',
        grade: 'A',
        source: pubmed('28834797'),
      },
      {
        text: 'Ganhos de forca sao parecidos em uma faixa ampla de repeticoes em reserva; a hipertrofia melhora mais perto da falha.',
        grade: 'B',
        source: pubmed('38970765'),
      },
    ],
  },
  {
    tag: 'Desempenho · Proximidade a falha',
    title: 'RIR e repeticoes em reserva',
    findings: [
      {
        text: 'Hipertrofia melhora mais perto da falha muscular (RIR baixo); ganhos de forca sao parecidos em uma faixa ampla de repeticoes em reserva.',
        grade: 'B',
        source: pubmed('38970765'),
      },
      {
        text: 'Nao ha consenso sobre o RIR ideal para hipertrofia. 1 a 3 repeticoes em reserva e uma referencia pratica comum, nao uma regra validada.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Desempenho · Intervalos',
    title: 'Descanso entre series',
    findings: [
      {
        text: 'Intervalos de 3 minutos superaram intervalos de 1 minuto para forca e hipertrofia em homens treinados.',
        grade: 'B',
        source: pubmed('26605807'),
      },
      {
        text: 'Descansos curtos (menos de 1 minuto) limitam o volume mantido por serie e podem prejudicar hipertrofia e forca.',
        grade: 'B',
      },
    ],
  },
  {
    tag: 'Desempenho · Amplitude',
    title: 'Amplitude de movimento completa vs parcial',
    findings: [
      {
        text: 'Amplitude de movimento completa tende a produzir maior hipertrofia que amplitude parcial, especialmente em alongamento do musculo.',
        grade: 'B',
      },
      {
        text: 'Parcial enfase em alongamento pode ser eficaz, mas os dados sao limitados. Amplitude completa e a recomendacao padrao.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Desempenho · Tempo de execucao',
    title: 'Tempo sob tensao e cadencia',
    findings: [
      {
        text: 'Tempos excêntricos lentos nao mostram vantagem clara sobre tempos tradicionais para hipertrofia quando o volume e igualado.',
        grade: 'B',
      },
      {
        text: 'O tempo sob tensao isolado nao e um preditor independente de hipertrofia; volume e proximidade a falha explicam mais.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Desempenho · Ordem',
    title: 'Ordem dos exercicios na sessao',
    findings: [
      {
        text: 'Realizar exercicios multiarticulares primeiro tende a preservar o desempenho neles; exercicios para grupos pequenos primeiro podem prejudicar os grandes.',
        grade: 'B',
      },
      {
        text: 'A ordem ideal depende do objetivo e da aderencia. Nao ha evidencia forte de uma ordem unica superior para todos.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Desempenho · Periodizacao',
    title: 'Periodizacao linear vs ondulatoria',
    findings: [
      {
        text: 'Periodizacao ondulatoria (variar volume e intensidade semanalmente) tende a ser ligeiramente superior a linear para forca, com diferenca pequena.',
        grade: 'B',
      },
      {
        text: 'Nenhuma periodizacao e consistentemente superior para hipertrofia. A escolha deve considerar aderencia e gerenciamento de fadiga.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Desempenho · Periodizacao em blocos',
    title: 'Periodizacao em blocos',
    findings: [
      {
        text: 'Periodizacao em blocos (acumulacao, intensificacao, realizacao) e usada em atletas; a evidencia direta para hipertrofia em nao atletas e limitada.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Desempenho · Deload',
    title: 'Semana de reducao (deload)',
    findings: [
      {
        text: 'Uma semana de deload no meio de um programa de alto volume reduziu ganhos de forca, sem diferir em hipertrofia, em um unico ECR.',
        grade: 'C',
        source: pubmed('38274324'),
      },
      {
        text: 'Deloads regulares sao recomendados por consenso de pratica, mas nao ha protocolo validado de frequencia e duracao.',
        grade: 'D',
      },
    ],
  },
  {
    tag: 'Desempenho · Volume minimo',
    title: 'Volume minimo efetivo',
    findings: [
      {
        text: 'Poucas series semanais (mesmo 1 a 4 por grupo muscular) ja geram hipertrofia mensuravel em iniciantes; mais volume traz mais ganho ate um ponto.',
        grade: 'B',
      },
      {
        text: 'O volume maximo recuperavel (MRV) e um conceito pratico, nao um valor mensuravel com consenso cientifico.',
        grade: 'D',
      },
    ],
  },
  /* ==================================================== RECUPERACAO E ESTILO DE VIDA */
  {
    tag: 'Recuperacao · Descanso entre sessoes',
    title: 'Recuperacao por grupo muscular',
    findings: [
      {
        text: 'Um mesmo grupo muscular parece precisar de cerca de 48 horas para recuperar a forca antes de ser treinado novamente; isso varia com volume e intensidade.',
        grade: 'B',
      },
      {
        text: 'Treinar um grupo muscular ainda dolorido nao parece prejudicar a hipertrofia, mas dor intensa pode indicar má adaptacao.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Recuperacao · Sono',
    title: 'Sono e forca muscular',
    findings: [
      {
        text: 'Sono inadequado pode reduzir forca em exercicios multiarticulares; a qualidade das revisoes e moderada a fraca.',
        grade: 'C',
        source: pubmed('29422383'),
      },
    ],
  },
  {
    tag: 'Recuperacao · Ritmo circadiano',
    title: 'Melhor horario para treinar',
    findings: [
      {
        text: 'Forca e potencia tendem a ser maiores no final da tarde e inicio da noite, mas as diferencas sao pequenas e individuais.',
        grade: 'C',
      },
      {
        text: 'O horario ideal e aquele que permite consistencia. Treinar em horario fixo pode melhorar a adaptacao circadiana.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Recuperacao · VFC',
    title: 'Variabilidade da frequencia cardiaca',
    findings: [
      {
        text: 'VFC e usada para monitorar recuperacao e estresse, mas a evidencia para ajustar o treino de forca com base nela e limitada.',
        grade: 'C',
      },
      {
        text: 'Nao ha consenso sobre valores de VFC que indiquem treinar versus descansar para praticantes de musculacao.',
        grade: 'D',
      },
    ],
  },
  {
    tag: 'Recuperacao · Sobretreinamento',
    title: 'Sindrome de sobretreinamento',
    findings: [
      {
        text: 'Sobretreinamento funcional (parada de progresso, fadiga, sono alterado) e reconhecido; o diagnostico exige exclusao de outras causas.',
        grade: 'C',
      },
      {
        text: 'Nao ha marcador unico validado para sobretreinamento em praticantes de musculacao.',
        grade: 'D',
      },
    ],
  },
  {
    tag: 'Recuperacao · Fadiga do SNC',
    title: 'Fadiga do sistema nervoso central',
    findings: [
      {
        text: '"Fadiga do SNC" e um conceito popular em forca, mas nao tem medida direta com consenso na ciencia do exercicio.',
        grade: 'C',
      },
      {
        text: 'Reduzir volume e intensidade por "fadiga do SNC" e extrapolacao, sem validacao para prescricao.',
        grade: 'D',
      },
    ],
  },
  /* ==================================================== SUPLEMENTACAO */
  {
    tag: 'Suplementos · Proteina',
    title: 'Proteina e hipertrofia',
    findings: [
      {
        text: 'A suplementacao proteica aumentou ganhos de massa e forca com treino de forca; o efeito sobre massa magra se estabilizou em cerca de 1,6 g/kg/dia em media populacional.',
        grade: 'A',
        source: pubmed('28698222'),
      },
    ],
  },
  {
    tag: 'Suplementos · Proteina',
    title: 'Distribuicao de proteina',
    findings: [
      {
        text: 'Distribuir proteina entre as refeições aumentou a sintese proteica muscular em 24h versus concentrar a noite, em estudo pequeno.',
        grade: 'C',
        source: pubmed('24477298'),
      },
    ],
  },
  {
    tag: 'Suplementos · Creatina',
    title: 'Creatina monoidratada',
    findings: [
      {
        text: 'Creatina monoidratada e o suplemento ergogenico mais eficaz para aumentar capacidade de exercicio de alta intensidade e massa magra no treino; e segura a longo prazo.',
        grade: 'A',
        source: pubmed('28615996'),
      },
      {
        text: '3 a 5 g/dia mantem estoques elevados; saturacao mais rapida com cerca de 0,3 g/kg/dia por 5 a 7 dias seguido de manutencao.',
        grade: 'A',
        source: pubmed('28615996'),
      },
    ],
  },
  {
    tag: 'Suplementos · Cafeina',
    title: 'Cafeina pré-treino',
    findings: [
      {
        text: 'Cafeina melhora desempenho em forca, resistencia muscular, potencia e salto. Doses de 3 a 6 mg/kg, cerca de 60 min antes, sao as mais estudadas.',
        grade: 'A',
        source: pubmed('33388079'),
      },
      {
        text: 'Efeitos na forca maxima sao pequenos (2 a 7%); maior consistencia em resistencia muscular e desempenho aerobio.',
        grade: 'B',
        source: pubmed('33388079'),
      },
    ],
  },
  {
    tag: 'Suplementos · Beta-alanina',
    title: 'Beta-alanina e carnosina',
    findings: [
      {
        text: 'Beta-alanina (4 a 6 g/dia por pelo menos 4 semanas) aumenta carnosina muscular e melhora desempenho em exercicios de 1 a 4 min; efeito na forca maxima e incerto.',
        grade: 'A',
        source: pubmed('26175657'),
      },
      {
        text: 'O efeito e maior em esforcos de 60 a 240 segundos; pouco beneficio abaixo de 60 segundos.',
        grade: 'B',
        source: pubmed('22270875'),
      },
    ],
  },
  {
    tag: 'Suplementos · Carboidrato',
    title: 'Carboidrato e desempenho de forca',
    findings: [
      {
        text: 'Carboidrato antes e durante o treino ajuda a manter o glicogeno e o desempenho em sessoes longas de forca; o efeito em sessoes curtas e incerto.',
        grade: 'B',
      },
    ],
  },
  {
    tag: 'Suplementos · Alcool',
    title: 'Alcool e recuperacao muscular',
    findings: [
      {
        text: 'Alcool agudo apos o treino pode reduzir a sintese proteica muscular e prejudicar a recuperacao; doses elevadas sao mais prejudiciais.',
        grade: 'B',
      },
      {
        text: 'Nao ha dose de alcool "segura" para recuperacao muscular definida por consenso em musculacao.',
        grade: 'D',
      },
    ],
  },
  /* ==================================================== METODOS DE TREINO */
  {
    tag: 'Metodos · BFR',
    title: 'Treino com restricao de fluxo sanguineo (BFR)',
    findings: [
      {
        text: 'Treino de baixa carga com BFR promove hipertrofia similar ao treino de alta carga, com ganhos de forca menores que a alta carga.',
        grade: 'A',
        source: pubmed('30306467'),
      },
      {
        text: 'Baixa carga com BFR e similar ao treino de alta carga para massa muscular, mas inferior para forca. E util para quem nao tolera altas cargas, exigindo protocolo de pressao.',
        grade: 'A',
        source: pubmed('29043659'),
      },
      {
        text: 'BFR produz aumentos de forca, hipertrofia e resistencia, mas e potencialmente benéfico a quem nao tolera altas cargas; a relacao risco-beneficio precisa de melhor entendimento.',
        grade: 'B',
        source: pubmed('36083329'),
      },
    ],
  },
  {
    tag: 'Metodos · Excentrico',
    title: 'Treino excêntrico',
    findings: [
      {
        text: 'Enfase na fase excêntrica e eficaz para hipertrofia e forca; sobrecarga excêntrica pode exigir supervisionamento.',
        grade: 'B',
      },
      {
        text: 'Treino excêntrico lento e usado em tendinopatias (ex.: tendinopatia patelar e do Aquiles) com boa evidencia clinica.',
        grade: 'B',
      },
    ],
  },
  {
    tag: 'Metodos · Isometrico',
    title: 'Contracao isometrica',
    findings: [
      {
        text: 'Treino isometrico melhora forca em angulos especificos e pode reduzir dor em tendinopatias; a hipertrofia e menor que no treino dinamico.',
        grade: 'B',
      },
      {
        text: 'Isometria em diferentes comprimentos musculares tem efeitos especificos de angulo; dados limitados para hipertrofia geral.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Metodos · Unilateral vs bilateral',
    title: 'Treino unilateral vs bilateral',
    findings: [
      {
        text: 'Treino unilateral produz ganhos similares ao bilateral quando o volume e igualado; ajuda em assimetrias e equilibrio.',
        grade: 'B',
      },
      {
        text: 'A forca bilateral pode nao transferir completamente para unilateral e vice-versa (especificidade de padrao de movimento).',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Metodos · Supersets e drop sets',
    title: 'Supersets e drop sets',
    findings: [
      {
        text: 'Supersets (agonista-antagonista) economizam tempo com perda pequena de desempenho; drop sets aumentam o volume em menos tempo.',
        grade: 'B',
      },
      {
        text: 'Drop sets podem ser eficazes para hipertrofia, mas a evidencia direta comparada ao treino tradicional e limitada.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Metodos · Rest-pause e cluster sets',
    title: 'Rest-pause e cluster sets',
    findings: [
      {
        text: 'Rest-pause permite mais repeticoes efetivas em pouco tempo; cluster sets mantem velocidade e potencia entre repeticoes.',
        grade: 'B',
      },
      {
        text: 'Evidencia para hipertrofia superior ao treino convencional e limitada e inconsistente.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Metodos · Treino em circuito',
    title: 'Treino em circuito',
    findings: [
      {
        text: 'Treino em circuito melhora condicionamento e forca moderada com economia de tempo; nao e superior ao treino tradicional para hipertrofia pura.',
        grade: 'B',
      },
      {
        text: 'Para forca maxima, circuitos com pouco descanso podem limitar a carga e os ganhos.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Metodos · Pliometria',
    title: 'Pliometria: potencia e salto',
    findings: [
      {
        text: 'Treino pliometrico melhora salto, potencia e economia de corrida; exige base de forca e progressao para reduzir o risco de lesao.',
        grade: 'B',
      },
      {
        text: 'Pliometria em praticantes de musculacao sem base de forca tem evidencia limitada e maior risco.',
        grade: 'C',
      },
    ],
  },
  /* ==================================================== POPULACOES */
  {
    tag: 'Populacoes · Idosos',
    title: 'Sarcopenia e treinamento de forca em idosos',
    findings: [
      {
        text: 'Treinamento de forca combate a sarcopenia em idosos; melhora massa muscular, forca e funcao fisica.',
        grade: 'B',
      },
      {
        text: 'Baixa carga com BFR e alternativa eficaz para idosos que nao toleram alta carga.',
        grade: 'B',
        source: pubmed('30306467'),
      },
    ],
  },
  {
    tag: 'Populacoes · Mulheres',
    title: 'Treinamento de forca em mulheres',
    findings: [
      {
        text: 'Mulheres respondem ao treinamento de forca de forma similar aos homens em termos relativos de hipertrofia e forca.',
        grade: 'B',
      },
      {
        text: 'Dados sobre ajustes por fase do ciclo menstrual sao inconsistentes; nao ha protocolo validado por fase.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Populacoes · Adolescentes',
    title: 'Treino de forca na adolescencia',
    findings: [
      {
        text: 'Treinamento de forca e seguro e eficaz para adolescentes quando supervisionado e com tecnica adequada; nao prejudica o crescimento.',
        grade: 'B',
      },
      {
        text: 'Programas para adolescentes devem priorizar tecnica e progressao lenta. Carga maxima (1RM) nao e recomendada de rotina.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Populacoes · Gravidez',
    title: 'Gravidez e pós-parto',
    findings: [
      {
        text: 'Treinamento de forca na gravidez e seguro para gestações de baixo risco e beneficia mae e bebe; exige liberacao medica.',
        grade: 'C',
      },
      {
        text: 'Retorno ao treino apos o parto nao tem protocolo de consenso; retorno gradual e avaliacao do assoalho pelvico.',
        grade: 'D',
      },
    ],
  },
  {
    tag: 'Populacoes · Menopausa',
    title: 'Menopausa',
    findings: [
      {
        text: 'Treinamento de forca na menopausa ajuda a preservar massa muscular e densidade osea; beneficia a composicao corporal.',
        grade: 'C',
      },
      {
        text: 'Nao ha protocolo de treino especifico por fase da menopausa com consenso cientifico.',
        grade: 'D',
      },
    ],
  },
  /* ==================================================== SAUDE E LESOES */
  {
    tag: 'Saude · Dor lombar',
    title: 'Treino de forca e dor lombar',
    findings: [
      {
        text: 'Exercicios de fortalecimento de core e cadeia posterior reduzem dor lombar cronica e previnem recidivas.',
        grade: 'B',
      },
      {
        text: 'Levantamento terra e agachamento com dor lombar aguda exigem avaliacao profissional; nao sao contra-indicados de rotina se nao houver dor.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Saude · Tendinopatia patelar',
    title: 'Tendinopatia patelar (joelho do saltador)',
    findings: [
      {
        text: 'Programa excêntrico para o joelho e tratamento de primeira linha para tendinopatia patelar.',
        grade: 'B',
      },
      {
        text: 'Resultados variam; protocolo de 12 semanas e comum, mas nao ha padrao unico validado.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Saude · Tendinopatia do Aquiles',
    title: 'Tendinopatia do Aquiles',
    findings: [
      {
        text: 'Carregamento excêntrico do Aquiles e eficaz para tendinopatia insertional e nao-insertional; melhora dor e funcao.',
        grade: 'B',
      },
      {
        text: 'Protocolos (Alfredson vs pesado-lento) tem resultados similares; adesao e progressao importam mais.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Saude · Ombro',
    title: 'Ombro e sindrome de impacto',
    findings: [
      {
        text: 'Fortalecimento de manguito rotador e escápula melhora dor e funcao em sindrome de impacto subacromial.',
        grade: 'B',
      },
      {
        text: 'Evitar elevacao lateral acima de 90 graus e remada alta com cotovelos acima dos ombros e recomendacao pratica, nao consenso rigido.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Saude · Hipertensao',
    title: 'Treino de forca e pressao arterial',
    findings: [
      {
        text: 'Treinamento de forca reduz pressao arterial em hipertensos; efeito moderado, similar ao exercicio aerobio.',
        grade: 'B',
      },
      {
        text: 'Hipertensos nao controlados devem evitar esforço maximo e retencao de respiracao (manobra de Valsalva) sob orientacao medica.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Saude · Diabetes tipo 2',
    title: 'Treino de forca e diabetes tipo 2',
    findings: [
      {
        text: 'Treinamento de forca melhora controle glicemico e sensibilidade a insulina em diabetes tipo 2.',
        grade: 'B',
      },
      {
        text: 'Combinar forca com aerobio traz maiores beneficios glicemicos que qualquer um sozinho.',
        grade: 'C',
      },
    ],
  },
  {
    tag: 'Saude · Osteoporose',
    title: 'Treinamento de forca e densidade osea',
    findings: [
      {
        text: 'Treinamento de forca e impacto (salto) aumentam ou preservam a densidade mineral osea em pós-menopausicas.',
        grade: 'B',
      },
      {
        text: 'Exercicios de flexao de coluna carregada devem ser evitados em osteoporose estabelecida; avaliacao medica previa.',
        grade: 'C',
      },
    ],
  },
  /* ==================================================== EQUIPAMENTO E ACESSORIOS */
  {
    tag: 'Especifico · Cinto',
    title: 'Cinto de levantamento de peso',
    findings: [
      {
        text: 'Cinto aumenta pressao intra-abdominal e pode melhorar desempenho em agachamento e levantamento terra com carga pesada.',
        grade: 'C',
      },
      {
        text: 'Uso de cinto nao protege contra lesao e nao substitui tecnica; uso contínuo pode reduzir a ativacao do core.',
        grade: 'D',
      },
    ],
  },
  {
    tag: 'Especifico · Calçados',
    title: 'Calçados de halterofilismo',
    findings: [
      {
        text: 'Sapatos com solado rigido e elevacao de calcanhar ajudam na profundidade do agachamento e posicao do tronco.',
        grade: 'C',
      },
      {
        text: 'Nao ha evidencia que calçados especificos reduzam lesao ou melhorem hipertrofia; sao preferencia individual.',
        grade: 'D',
      },
    ],
  },
  /* ==================================================== GERAL (mantido) */
  {
    tag: 'Desempenho',
    title: 'Musculacao e forca',
    findings: [
      {
        text: 'Mais volume semanal aumenta forca e hipertrofia, com retornos decrescentes. Frequencia maior ajuda principalmente por distribuir volume.',
        grade: 'B',
        source: pubmed('41343037'),
      },
      {
        text: 'Ganhos de forca sao parecidos em uma faixa ampla de repeticoes em reserva; hipertrofia melhora mais perto da falha.',
        grade: 'B',
        source: pubmed('38970765'),
      },
      {
        text: 'Intervalos de 3 minutos superaram 1 minuto para forca e hipertrofia em homens treinados.',
        grade: 'B',
        source: pubmed('26605807'),
      },
      {
        text: 'Treino de core melhorou equilibrio, salto e arremesso em revisao de 22 estudos.',
        grade: 'B',
        source: pubmed('37867742'),
      },
    ],
  },
  {
    tag: 'Híbrido',
    title: 'Forca + condicionamento',
    findings: [
      {
        text: 'Treinar forca e aerobio juntos nao compromete hipertrofia nem forca maxima, mas pode atenuar ganhos de forca explosiva, sobretudo na mesma sessao.',
        grade: 'A',
        source: pubmed('34757594'),
      },
      {
        text: 'Corrida, muitas sessoes e sessoes longas de endurance foram os fatores mais associados à interferencia.',
        grade: 'B',
        source: pubmed('22002517'),
      },
      {
        text: 'Nao existe ensaio de organização híbrida semanal em pessoa com LCA nao operado. A distribuicao sera princípio, nao prescricao validada.',
        grade: 'D',
      },
    ],
  },
  {
    tag: 'Esporte',
    title: 'Volei e retorno ao esporte',
    findings: [
      {
        text: 'O volei exige saltos, aterrissagens e mudancas de direção. Em jovens, as lesões mais comuns foram tornozelo, punho/mao/dedos e joelho.',
        grade: 'B',
        source: pubmed('37789463'),
      },
      {
        text: 'Retorno ao esporte apos LCA deve ser por criterios e continuum participação → esporte → performance, com decisão multidisciplinar e prontidão psicológica.',
        grade: 'B',
        source: pubmed('32347344'),
      },
      {
        text: 'Risco de segunda lesão de LCA: 15% no geral, 21% abaixo de 25 anos e 23% quando jovem e retornando ao esporte.',
        grade: 'A',
        source: pubmed('26772611'),
      },
    ],
  },
  {
    tag: 'Nutrição',
    title: 'Alimentacao e recuperacao',
    findings: [
      {
        text: 'A suplementacao proteica aumentou ganhos de massa e forca com treino de forca; o efeito sobre massa magra se estabilizou em cerca de 1,6 g/kg/dia em media populacional.',
        grade: 'A',
        source: pubmed('28698222'),
      },
      {
        text: 'Distribuir proteina entre as refeições aumentou a sintese proteica muscular em 24h versus concentrar a noite, em estudo pequeno.',
        grade: 'C',
        source: pubmed('24477298'),
      },
      {
        text: 'Fibras associaram-se a melhores desfechos cardiovasculares e mortalidade em revisao de estudos observacionais.',
        grade: 'B',
        source: pubmed('29566200'),
      },
      {
        text: 'Baixa disponibilidade energetica e um risco à saude e à recuperacao; o consenso IOC recomenda evitar déficits agressivos.',
        grade: 'B',
        source: pubmed('37752011'),
      },
    ],
  },
  {
    tag: 'Rotina',
    title: 'Divisao de treino e recuperacao',
    findings: [
      {
        text: 'Full body e split produzem ganhos semelhantes de forca e hipertrofia quando o volume e equiparado. A escolha e de aderencia e recuperacao.',
        grade: 'B',
        source: pubmed('38595233'),
      },
      {
        text: 'Uma semana de deload no meio de um programa de alto volume reduziu ganhos de forca, sem diferir em hipertrofia, em um único ECR.',
        grade: 'C',
        source: pubmed('38274324'),
      },
      {
        text: 'Sono inadequado pode reduzir forca em exercicios multiarticulares; a qualidade das revisoes e moderada a fraca.',
        grade: 'C',
        source: pubmed('29422383'),
      },
    ],
  },
];

function GradeBadge({ grade }: { grade: Grade }) {
  return (
    <Badge tone={GRADE_TONE[grade]}>
      {grade} · {GRADE_LABEL[grade]}
    </Badge>
  );
}

export function Research() {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        eyebrow="Base científica"
        title="Research"
        subtitle="Evidência antes da prescrição: o que os estudos sustentam, com que grau de confiança."
      />

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader
            title="Como ler esta base"
            subtitle="Síntese de revisões sistemáticas, metanálises, ensaios e consensos consultados em 23/12/2026."
          />
          <Badge tone="purple">Última varredura: 23/12/2026</Badge>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(GRADE_LABEL) as Grade[]).map((grade) => (
            <div key={grade} className="rounded-xl border border-line/70 bg-white/[0.02] p-3">
              <GradeBadge grade={grade} />
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                {grade === 'A' && 'Estudos consistentes ou consenso amplo.'}
                {grade === 'B' && 'Resultados razoavelmente consistentes, com limitações.'}
                {grade === 'C' && 'Poucos estudos, amostras pequenas ou desfechos indiretos.'}
                {grade === 'D' && 'Dados insuficientes. Ausência de evidência não prova ausência de benefício.'}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted/85">
          <FlaskConical size={13} className="mt-0.5 shrink-0" />
          A maioria dos estudos envolve pacientes já operados ou atletas. A aplicabilidade ao seu caso
          (LCA e menisco sem cirurgia) é parcial e precisa da avaliação do seu ortopedista e fisioterapeuta.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {TOPICS.map((topic) => (
          <Card key={topic.title} className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{topic.tag}</Badge>
            </div>
            <h3 className="mt-2 text-[15px] font-semibold text-ink">{topic.title}</h3>
            <ul className="mt-3 space-y-3">
              {topic.findings.map((finding) => (
                <li key={finding.text} className="rounded-xl border border-line/60 bg-white/[0.015] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <GradeBadge grade={finding.grade} />
                    {finding.source && (
                      <a
                        href={finding.source.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[10.5px] text-primary-soft underline decoration-line underline-offset-2 hover:text-ink"
                      >
                        {finding.source.label}
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-muted">{finding.text}</p>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <SectionHeader title="Limites desta base" subtitle="O que o VYORA não faz com esses dados." />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3 text-[11.5px] leading-relaxed text-amber-100/90">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            Não diagnostica, não interpreta exame e não libera exercício para o joelho lesionado.
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3 text-[11.5px] leading-relaxed text-emerald-100/90">
            <ShieldCheck size={14} className="mt-0.5 shrink-0" />
            Usa a evidência para recomendar, explicar riscos e preparar perguntas para a consulta.
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-line/70 bg-white/[0.02] p-3 text-[11.5px] leading-relaxed text-muted sm:col-span-2">
            <BookOpen size={14} className="mt-0.5 shrink-0" />
            Documentação completa em <code className="text-ink">docs/research/</code>, com referências,
            comparações e questões pendentes. Nenhuma meta de peso, percentual de gordura ou déficit calórico é
            definida aqui.
          </div>
        </div>
      </Card>
    </div>
  );
}
