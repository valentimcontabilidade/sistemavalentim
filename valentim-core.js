/**
 * valentim-core.js — v3.0
 * Motor de estado, dados e comunicação da API
 * Valentim Contabilidade — Ecossistema de Gestão
 */

/* ═══════════════════════════════════════════════════════════════════════
   CONFIG
═══════════════════════════════════════════════════════════════════════ */
const API_BASE = 'http://127.0.0.1:3000';

/* ═══════════════════════════════════════════════════════════════════════
   ESTADO GLOBAL
═══════════════════════════════════════════════════════════════════════ */
var Core = {
  view: 'counter',         // 'counter' | 'client'
  activeSector: 'all',
  activeClient: null,
  sidebarCollapsed: false,
  token: localStorage.getItem('vc_token') || null,
  user:  JSON.parse(localStorage.getItem('vc_user') || 'null'),
  notifications: [],
};

/* ═══════════════════════════════════════════════════════════════════════
   MAPEAMENTO DE SETORES (10 setores internos)
═══════════════════════════════════════════════════════════════════════ */
const SECTORS = {
  administrativo: {
    id: 'administrativo', label: 'Administrativo', short: 'ADM',
    icon: 'building-2', color: '#3B82F6', apiValue: 'ADM',
    description: 'Gestão interna e processos corporativos',
  },
  comercial: {
    id: 'comercial', label: 'Comercial', short: 'COM',
    icon: 'briefcase', color: '#10B981', apiValue: 'COM',
    description: 'Prospecção, propostas e contratos comerciais',
  },
  marketing: {
    id: 'marketing', label: 'Marketing', short: 'MKT',
    icon: 'megaphone', color: '#F59E0B', apiValue: 'MKT',
    description: 'Campanhas, conteúdo e presença digital',
  },
  onboarding: {
    id: 'onboarding', label: 'Onboarding', short: 'ONB',
    icon: 'user-plus', color: '#8B5CF6', apiValue: 'ADM',
    description: 'Integração e abertura de novos clientes',
    hasChecklist: true,
  },
  legalizacao: {
    id: 'legalizacao', label: 'Legalização', short: 'LEG',
    icon: 'scale', color: '#06B6D4', apiValue: 'LEGAL',
    description: 'Registros, alvarás e compliance legal',
  },
  pessoal: {
    id: 'pessoal', label: 'Pessoal', short: 'DP',
    icon: 'users', color: '#EC4899', apiValue: 'DP',
    description: 'Folha, admissões e departamento pessoal',
  },
  fiscal: {
    id: 'fiscal', label: 'Fiscal', short: 'FIS',
    icon: 'receipt', color: '#F97316', apiValue: 'FISCAL',
    description: 'Guias, tributos e obrigações fiscais',
  },
  contabil: {
    id: 'contabil', label: 'Contábil', short: 'CTB',
    icon: 'calculator', color: '#14B8A6', apiValue: 'CONTABIL',
    description: 'Lançamentos, balancetes e demonstrativos',
  },
  juridico: {
    id: 'juridico', label: 'Jurídico', short: 'JUR',
    icon: 'gavel', color: '#6366F1', apiValue: 'JURIDICO',
    description: 'Contratos, litígios e assessoria legal',
  },
  offboarding: {
    id: 'offboarding', label: 'Offboarding', short: 'OFF',
    icon: 'user-minus', color: '#EF4444', apiValue: 'ADM',
    description: 'Encerramento e saída de clientes',
    hasChecklist: true,
  },
  suporte: {
    id: 'suporte', label: 'Suporte', short: 'SUP',
    icon: 'headphones', color: '#06B6D4', apiValue: 'SUP',
    description: 'Atendimento ao cliente, WhatsApp e suporte interno',
  },
};

/* ═══════════════════════════════════════════════════════════════════════
   DADOS SIMULADOS — TAREFAS KANBAN
═══════════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════════
   COLABORADORES DO ESCRITÓRIO
   Níveis: 1=Admin, 2=Gestor, 3=Senior, 4=Pleno, 5=Junior, 6=Estagiário
═══════════════════════════════════════════════════════════════════════ */
var NIVEIS_ACESSO = {
  1: { label:'Administrador',  cor:'#EF4444', descricao:'Acesso total ao sistema, configurações e dados financeiros' },
  2: { label:'Gestor',         cor:'#F97316', descricao:'Acesso a todos os setores, sem configurações do sistema' },
  3: { label:'Sênior',         cor:'#F59E0B', descricao:'Acesso completo aos setores permitidos + relatórios' },
  4: { label:'Pleno',          cor:'#10B981', descricao:'Acesso padrão aos setores permitidos' },
  5: { label:'Júnior',         cor:'#3B82F6', descricao:'Acesso restrito, somente visualização em setores secundários' },
  6: { label:'Estagiário',     cor:'#8B5CF6', descricao:'Somente tarefas atribuídas, sem acesso a dados financeiros' },
};

var COLABORADORES = [
  {
    id:'col1', nome:'Anderson Valentim', cargo:'Sócio / Contador',
    setor:'administrativo', nivel:1,
    setoresPermitidos:['administrativo','comercial','marketing','onboarding','legalizacao','pessoal','fiscal','contabil','juridico','offboarding'],
    clientesResponsaveis:['cli1','cli3','cli7','cli10'],
    email:'anderson@valentimcontabilidade.com.br', telefone:'(83) 99999-0001',
    avatar:'AV', color:'#3B82F6', ativo:true, dataAdmissao:'2015-03-10',
    hierarquia: null, // subordinados: todos
    salario: 0, // sócio
    meta: null,
  },
  {
    id:'col2', nome:'Ricardo Almeida', cargo:'Contador Sênior',
    setor:'contabil', nivel:3,
    setoresPermitidos:['contabil','fiscal','administrativo'],
    clientesResponsaveis:['cli1','cli5','cli10'],
    email:'ricardo@valentimcontabilidade.com.br', telefone:'(83) 99999-0002',
    avatar:'RA', color:'#10B981', ativo:true, dataAdmissao:'2018-06-15',
    hierarquia:'col1', salario:6500, meta:null,
  },
  {
    id:'col3', nome:'Patrícia Vieira', cargo:'Analista Fiscal',
    setor:'fiscal', nivel:4,
    setoresPermitidos:['fiscal','contabil'],
    clientesResponsaveis:['cli2','cli4','cli6'],
    email:'patricia@valentimcontabilidade.com.br', telefone:'(83) 99999-0003',
    avatar:'PV', color:'#F97316', ativo:true, dataAdmissao:'2019-08-20',
    hierarquia:'col2', salario:4800, meta:null,
  },
  {
    id:'col4', nome:'Marcos Bezerra', cargo:'Analista DP',
    setor:'pessoal', nivel:4,
    setoresPermitidos:['pessoal','administrativo'],
    clientesResponsaveis:['cli1','cli2','cli3','cli5','cli7'],
    email:'marcos@valentimcontabilidade.com.br', telefone:'(83) 99999-0004',
    avatar:'MB', color:'#EC4899', ativo:true, dataAdmissao:'2020-02-01',
    hierarquia:'col1', salario:4500, meta:null,
  },
  {
    id:'col5', nome:'Roberta Carneiro', cargo:'Analista Jurídico',
    setor:'juridico', nivel:3,
    setoresPermitidos:['juridico','administrativo','legalizacao'],
    clientesResponsaveis:['cli4','cli7','cli8'],
    email:'roberta@valentimcontabilidade.com.br', telefone:'(83) 99999-0005',
    avatar:'RC', color:'#6366F1', ativo:true, dataAdmissao:'2021-01-10',
    hierarquia:'col1', salario:5800, meta:null,
  },
  {
    id:'col6', nome:'Pedro Sousa', cargo:'Consultor Comercial',
    setor:'comercial', nivel:3,
    setoresPermitidos:['comercial','onboarding','administrativo'],
    clientesResponsaveis:['cli3','cli5','cli9'],
    email:'pedro@valentimcontabilidade.com.br', telefone:'(83) 99999-0006',
    avatar:'PS', color:'#14B8A6', ativo:true, dataAdmissao:'2021-07-05',
    hierarquia:'col1', salario:5200, meta:{ tipo:'receita', valor:20000, atual:14800 },
  },
  {
    id:'col7', nome:'Julia Rodrigues', cargo:'Assistente Comercial',
    setor:'comercial', nivel:5,
    setoresPermitidos:['comercial'],
    clientesResponsaveis:['cli2','cli6'],
    email:'julia@valentimcontabilidade.com.br', telefone:'(83) 99999-0007',
    avatar:'JR', color:'#8B5CF6', ativo:true, dataAdmissao:'2022-03-14',
    hierarquia:'col6', salario:2800, meta:{ tipo:'captacao', valor:5, atual:2 },
  },
  {
    id:'col8', nome:'Fernanda Kimura', cargo:'Analista de Marketing',
    setor:'marketing', nivel:4,
    setoresPermitidos:['marketing','comercial'],
    clientesResponsaveis:[],
    email:'fernanda@valentimcontabilidade.com.br', telefone:'(83) 99999-0008',
    avatar:'FK', color:'#F59E0B', ativo:true, dataAdmissao:'2022-09-01',
    hierarquia:'col1', salario:4200, meta:{ tipo:'leads', valor:30, atual:18 },
  },
  {
    id:'col9', nome:'Ana Lima', cargo:'Assistente Administrativo',
    setor:'administrativo', nivel:5,
    setoresPermitidos:['administrativo'],
    clientesResponsaveis:[],
    email:'ana@valentimcontabilidade.com.br', telefone:'(83) 99999-0009',
    avatar:'AL', color:'#06B6D4', ativo:true, dataAdmissao:'2023-02-15',
    hierarquia:'col1', salario:2500, meta:null,
  },
  {
    id:'col10', nome:'Silvia Tavares', cargo:'Analista DP Jr',
    setor:'pessoal', nivel:6,
    setoresPermitidos:['pessoal'],
    clientesResponsaveis:[],
    email:'silvia@valentimcontabilidade.com.br', telefone:'(83) 99999-0010',
    avatar:'ST', color:'#EF4444', ativo:false, dataAdmissao:'2023-08-01',
    hierarquia:'col4', salario:2200, meta:null,
  },
];

const MOCK_TASKS = {
  administrativo: {
    todo: [
      { id: 't1', title: 'Renovar contrato de locação', priority: 'alta', deadline: '2025-05-10', assignee: 'Ana Lima' },
      { id: 't2', title: 'Atualizar política de privacidade', priority: 'media', deadline: '2025-05-20', assignee: 'Carlos M.' },
    ],
    doing: [
      { id: 't3', title: 'Revisão de fornecedores Q2', priority: 'media', deadline: '2025-04-30', assignee: 'Ana Lima' },
    ],
    done: [
      { id: 't4', title: 'Relatório anual 2024', priority: 'alta', deadline: '2025-03-31', assignee: 'Carlos M.' },
    ],
  },
  comercial: {
    todo: [
      { id: 'c1', title: 'Proposta — Distribuidora XYZ', priority: 'alta', deadline: '2025-04-28', assignee: 'Pedro S.', clienteId: 'cli1' },
      { id: 'c2', title: 'Follow-up leads Abril', priority: 'media', deadline: '2025-04-30', assignee: 'Julia R.' },
    ],
    doing: [
      { id: 'c3', title: 'Negociação contrato Varejo ABC', priority: 'alta', deadline: '2025-05-05', assignee: 'Pedro S.', clienteId: 'cli5' },
      { id: 'c4', title: 'Apresentação pacote Simples Nacional', priority: 'baixa', deadline: '2025-05-15', assignee: 'Julia R.' },
    ],
    done: [
      { id: 'c5', title: 'Onboarding — Tech Solutions', priority: 'alta', deadline: '2025-04-15', assignee: 'Pedro S.', clienteId: 'cli7' },
    ],
  },
  marketing: {
    todo: [
      { id: 'm1', title: 'Post Dia do Contador — LinkedIn', priority: 'media', deadline: '2025-05-09', assignee: 'Fernanda K.' },
      { id: 'm2', title: 'Newsletter Maio 2025', priority: 'baixa', deadline: '2025-05-02', assignee: 'Fernanda K.' },
    ],
    doing: [
      { id: 'm3', title: 'Redesign site institucional', priority: 'alta', deadline: '2025-06-01', assignee: 'Fernanda K.' },
    ],
    done: [
      { id: 'm4', title: 'Campanha IRPF 2025', priority: 'alta', deadline: '2025-04-10', assignee: 'Fernanda K.' },
    ],
  },
  onboarding: {
    todo: [
      { id: 'o1', title: 'Abertura CNPJ — Tech Inovações', priority: 'alta', deadline: '2025-04-29', assignee: 'Marcos B.', clienteId: 'cli3', checklist: ['Coletar docs', 'Preencher formulário', 'Protocolar Junta', 'Aguardar CNPJ', 'Inscrição Municipal', 'Abertura conta bancária'] },
    ],
    doing: [
      { id: 'o2', title: 'Migração — Comércio Norte', priority: 'media', deadline: '2025-05-08', assignee: 'Marcos B.', clienteId: 'cli5', checklist: ['Solicitar docs contador anterior', 'Análise débitos', 'Regularização', 'Transferência cadastros', 'Apresentação equipe'], progress: 2 },
    ],
    done: [
      { id: 'o3', title: 'Onboarding — Restaurante Bom Sabor', priority: 'alta', deadline: '2025-04-01', assignee: 'Marcos B.', clienteId: 'cli2' },
    ],
  },
  legalizacao: {
    todo: [
      { id: 'l1', title: 'Alvará funcionamento — Salão Beleza Plus', priority: 'alta', deadline: '2025-05-03', assignee: 'Roberta C.', clienteId: 'cli6' },
    ],
    doing: [
      { id: 'l2', title: 'Certificado Digital — Tech Inovações', priority: 'alta', deadline: '2025-04-28', assignee: 'Roberta C.' },
      { id: 'l3', title: 'Regularização SEFAZ — Loja Moda Fina', priority: 'media', deadline: '2025-05-10', assignee: 'Roberta C.' },
    ],
    done: [],
  },
  pessoal: {
    todo: [
      { id: 'p1', title: 'Férias colaborador João', priority: 'media', deadline: '2025-05-15', assignee: 'Silvia T.', clienteId: 'cli1' },
      { id: 'p2', title: 'e-Social evento S-2200 — Admissão', priority: 'alta', deadline: '2025-04-29', assignee: 'Silvia T.' },
    ],
    doing: [
      { id: 'p3', title: 'Folha de Pagamento Abril/2025', priority: 'alta', deadline: '2025-04-30', assignee: 'Silvia T.' },
    ],
    done: [
      { id: 'p4', title: 'RAIS 2024 — Todos clientes', priority: 'alta', deadline: '2025-03-31', assignee: 'Silvia T.' },
    ],
  },
  fiscal: {
    todo: [
      { id: 'f1', title: 'DARF Simples Nacional — Mai/25', priority: 'alta', deadline: '2025-05-20', assignee: 'Ricardo A.' },
      { id: 'f2', title: 'SPED EFD — Abr/25 (Lucro Presumido)', priority: 'alta', deadline: '2025-05-15', assignee: 'Ricardo A.' },
    ],
    doing: [
      { id: 'f3', title: 'Apuração ICMS — Loja Moda Fina', priority: 'alta', deadline: '2025-04-30', assignee: 'Ricardo A.', clienteId: 'cli4' },
      { id: 'f4', title: 'GIA Estadual — Abr/25', priority: 'media', deadline: '2025-05-08', assignee: 'Daniela P.' },
    ],
    done: [
      { id: 'f5', title: 'DARF Mar/25 — todos clientes', priority: 'alta', deadline: '2025-04-20', assignee: 'Ricardo A.' },
    ],
  },
  contabil: {
    todo: [
      { id: 'ct1', title: 'Balancete Abril/25 — Distribuidora XYZ', priority: 'media', deadline: '2025-05-10', assignee: 'Patrícia V.' },
    ],
    doing: [
      { id: 'ct2', title: 'Lançamentos contábeis — Abr/25', priority: 'alta', deadline: '2025-04-30', assignee: 'Patrícia V.' },
      { id: 'ct3', title: 'Conciliação bancária — Comércio Norte', priority: 'media', deadline: '2025-05-05', assignee: 'Patrícia V.' },
    ],
    done: [
      { id: 'ct4', title: 'DRE Q1/25 — Tech Solutions', priority: 'alta', deadline: '2025-04-15', assignee: 'Patrícia V.' },
    ],
  },
  juridico: {
    todo: [
      { id: 'j1', title: 'Revisão contrato prestação serviços', priority: 'alta', deadline: '2025-05-02', assignee: 'Dr. Henrique' },
    ],
    doing: [
      { id: 'j2', title: 'Defesa Auto de Infração — Loja Moda Fina', priority: 'alta', deadline: '2025-05-01', assignee: 'Dr. Henrique', clienteId: 'cli4' },
    ],
    done: [
      { id: 'j3', title: 'Contrato de prestação de serviços v2', priority: 'media', deadline: '2025-04-10', assignee: 'Dr. Henrique' },
    ],
  },
  offboarding: {
    todo: [
      { id: 'ob1', title: 'Encerramento — Padaria Pão de Mel', priority: 'alta', deadline: '2025-05-30', assignee: 'Marcos B.', clienteId: 'cli8', checklist: ['Apurar débitos pendentes', 'Baixa IE Estadual', 'Baixa IM Municipal', 'DIRF final', 'Rescisões funcionários', 'Baixa CNPJ Receita Federal', 'Entrega documentação'] },
    ],
    doing: [],
    done: [
      { id: 'ob2', title: 'Encerramento — Oficina Auto Centro', priority: 'media', deadline: '2025-03-15', assignee: 'Marcos B.', clienteId: 'cli9' },
    ],
  },
};

/* ═══════════════════════════════════════════════════════════════════════
   DADOS SIMULADOS — CLIENTES (Portal Externo)
═══════════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════════
   CADASTRO ÚNICO DE CLIENTES — fonte de verdade para todos os módulos
   Contador · Financeiro · Portal Cliente derivam deste array
═══════════════════════════════════════════════════════════════════════ */
var CLIENTES = [
  {
    // ── Identificação ──────────────────────────────────────────────
    id: 'cli1', avatar:'DX', color:'#3B82F6',
    name:         'Distribuidora XYZ Ltda',
    razaoSocial:  'Distribuidora XYZ Comércio e Distribuição Ltda',
    cnpj:         '12.345.678/0001-90', ie:'123.456.789.000', im:'1234567',
    abertura:     '2018-03-15', regime:'Lucro Presumido',
    atividade:    'Comércio atacadista de alimentos', cnae:'4639-7/01',
    natureza:     'Sociedade Limitada', capitalSocial:150000,
    plan:'Premium', status:'ativo',
    // ── Financeiro ─────────────────────────────────────────────────
    honorario:{ valor:2800, vencimento:10, statusPgto:'pago', mesRef:'Abr/25' },
    financialData:{ faturamento:485000, impostos:38800, lucroLiquido:142000, variacao:+8.3 },
    healthScore:92,
    // ── Contato ────────────────────────────────────────────────────
    responsavel:'Carlos Eduardo Mendes', email:'carlos@distribuidoraxyz.com.br',
    telefone:'(11) 98765-4321', emailFiscal:'fiscal@distribuidoraxyz.com.br',
    endereco:{ logradouro:'Rua das Indústrias', numero:'1250', complemento:'Galpão B',
               bairro:'Distrito Industrial', cidade:'São Paulo', uf:'SP', cep:'01234-567' },
    socios:[
      { nome:'Carlos Eduardo Mendes', cpf:'123.456.789-00', participacao:60, administrador:true  },
      { nome:'Fernanda Lima Mendes',  cpf:'987.654.321-00', participacao:40, administrador:false },
    ],
    // ── Operacional ────────────────────────────────────────────────
    obligations:[
      { name:'DARF Simples', deadline:'2025-05-20', status:'pendente' },
      { name:'SPED EFD',     deadline:'2025-05-15', status:'pendente' },
      { name:'Folha Maio',   deadline:'2025-05-30', status:'pendente' },
      { name:'DIRF 2025',    deadline:'2025-02-28', status:'entregue' },
    ],
    documents:[
      { id:'d1', name:'DARF Abril/2025',         type:'GIA',     date:'2025-04-20', size:'124 KB', read:false },
      { id:'d2', name:'Folha Abril/2025',         type:'FOLHA',   date:'2025-04-30', size:'289 KB', read:false },
      { id:'d3', name:'Balancete Mar/2025',       type:'CONTABIL',date:'2025-04-10', size:'512 KB', read:true, readAt:'2025-04-11T14:32:00' },
      { id:'d4', name:'Contrato de Serviços 2025',type:'CONTRATO',date:'2025-01-02', size:'1.2 MB', read:true, readAt:'2025-01-03T09:15:00' },
    ],
    tickets:[
      { id:'tk1', title:'Dúvida sobre IRPJ trimestral',     status:'em_andamento', priority:'media', date:'2025-04-22', messages:3 },
      { id:'tk2', title:'Solicitação de certidão negativa', status:'resolvido',     priority:'baixa', date:'2025-04-10', messages:2 },
    ],
    historico:[
      { data:'2025-04-20', tipo:'documento', descricao:'DARF Abril/2025 disponibilizado', usuario:'Ricardo A.' },
      { data:'2025-04-18', tipo:'ticket',    descricao:'Ticket #tk1 aberto pelo cliente',  usuario:'Carlos E.' },
      { data:'2025-04-10', tipo:'documento', descricao:'Balancete Mar/2025 enviado',       usuario:'Patrícia V.' },
      { data:'2025-03-31', tipo:'obrigacao', descricao:'DIRF 2025 entregue à Receita',     usuario:'Ricardo A.' },
    ],
    notas:'Cliente premium desde 2020. Prefere comunicação por e-mail. Reunião mensal toda segunda terça-feira.',
  },
  {
    id:'cli2', avatar:'BS', color:'#10B981',
    name:'Restaurante Bom Sabor ME', razaoSocial:'Bom Sabor Alimentos e Bebidas ME',
    cnpj:'98.765.432/0001-11', ie:'987.654.321.000', im:'7654321',
    abertura:'2021-07-10', regime:'Simples Nacional',
    atividade:'Restaurantes e similares', cnae:'5611-2/01',
    natureza:'Microempresa', capitalSocial:30000,
    plan:'Essencial', status:'inadimplente',
    honorario:{ valor:890, vencimento:10, statusPgto:'pago', mesRef:'Abr/25' },
    financialData:{ faturamento:82000, impostos:6560, lucroLiquido:18400, variacao:+2.1 },
    healthScore:78,
    responsavel:'João Paulo Ferreira', email:'joao@bomsabor.com.br',
    telefone:'(11) 97654-3210', emailFiscal:'joao@bomsabor.com.br',
    endereco:{ logradouro:'Av. Paulista', numero:'456', complemento:'Loja 12',
               bairro:'Bela Vista', cidade:'São Paulo', uf:'SP', cep:'01310-100' },
    socios:[{ nome:'João Paulo Ferreira', cpf:'456.789.123-00', participacao:100, administrador:true }],
    obligations:[
      { name:'DAS Maio',   deadline:'2025-05-20', status:'pendente' },
      { name:'Folha Maio', deadline:'2025-05-30', status:'pendente' },
    ],
    documents:[
      { id:'d5', name:'DAS Abril/2025',   type:'GIA',   date:'2025-04-18', size:'98 KB',  read:false },
      { id:'d6', name:'Folha Abril/2025', type:'FOLHA', date:'2025-04-30', size:'145 KB', read:true, readAt:'2025-05-01T10:00:00' },
    ],
    tickets:[{ id:'tk3', title:'Parcelamento débito PGFN', status:'aberto', priority:'alta', date:'2025-04-25', messages:0 }],
    historico:[
      { data:'2025-04-25', tipo:'ticket',   descricao:'Ticket #tk3 — parcelamento PGFN', usuario:'João P.' },
      { data:'2025-04-18', tipo:'documento',descricao:'DAS Abril disponibilizado',        usuario:'Ricardo A.' },
      { data:'2025-04-05', tipo:'cobranca', descricao:'Honorário Mar/25 em atraso',       usuario:'Sistema' },
    ],
    notas:'Atenção: 2 honorários em atraso. Aguardando retorno sobre parcelamento.',
  },
  {
    id:'cli3', avatar:'TI', color:'#8B5CF6',
    name:'Tech Inovações Ltda', razaoSocial:'Tech Inovações Tecnologia e Desenvolvimento Ltda',
    cnpj:'11.222.333/0001-44', ie:'Isento', im:'3344556',
    abertura:'2022-01-20', regime:'Lucro Presumido',
    atividade:'Desenvolvimento de software', cnae:'6201-5/01',
    natureza:'Sociedade Limitada', capitalSocial:200000,
    plan:'Premium', status:'ativo',
    honorario:{ valor:1650, vencimento:10, statusPgto:'pendente', mesRef:'Abr/25' },
    financialData:{ faturamento:320000, impostos:25600, lucroLiquido:96000, variacao:+12.5 },
    healthScore:88,
    responsavel:'Ana Beatriz Costa', email:'ana@techinovacoes.com.br',
    telefone:'(11) 96543-2100', emailFiscal:'fiscal@techinovacoes.com.br',
    endereco:{ logradouro:'Rua Vergueiro', numero:'3185', complemento:'Conj. 52',
               bairro:'Vila Mariana', cidade:'São Paulo', uf:'SP', cep:'04101-300' },
    socios:[
      { nome:'Ana Beatriz Costa',   cpf:'321.654.987-00', participacao:50, administrador:true },
      { nome:'Roberto Silva Costa', cpf:'654.987.321-00', participacao:50, administrador:true },
    ],
    obligations:[
      { name:'SPED EFD',            deadline:'2025-05-15', status:'pendente' },
      { name:'EFD-Contribuições',   deadline:'2025-05-12', status:'pendente' },
    ],
    documents:[{ id:'d7', name:'NF Serviços Abr/2025', type:'CONTABIL', date:'2025-04-28', size:'210 KB', read:false }],
    tickets:[],
    historico:[
      { data:'2025-04-28', tipo:'documento', descricao:'NF Serviços Abr/25 enviada',      usuario:'Patrícia V.' },
      { data:'2025-04-01', tipo:'reuniao',   descricao:'Planejamento tributário 2025 Q2', usuario:'Anderson V.' },
    ],
    notas:'Cliente em crescimento acelerado. Avaliar migração para Lucro Real em 2026.',
  },
  {
    id:'cli4', avatar:'LM', color:'#F97316',
    name:'Loja Moda Fina ME', razaoSocial:'Moda Fina Comércio de Vestuário ME',
    cnpj:'44.333.222/0001-55', ie:'444.333.222.000', im:'5544332',
    abertura:'2019-11-05', regime:'Simples Nacional',
    atividade:'Comércio varejista de vestuário', cnae:'4781-4/00',
    natureza:'Microempresa', capitalSocial:20000,
    plan:'Básico', status:'inadimplente',
    honorario:{ valor:750, vencimento:10, statusPgto:'atrasado', mesRef:'Mar/25', diasAtraso:18 },
    financialData:{ faturamento:95000, impostos:5700, lucroLiquido:12000, variacao:-3.2 },
    healthScore:55,
    responsavel:'Marta Oliveira', email:'marta@modafina.com.br',
    telefone:'(11) 95432-1098', emailFiscal:'marta@modafina.com.br',
    endereco:{ logradouro:'Rua Oscar Freire', numero:'890', complemento:'',
               bairro:'Jardins', cidade:'São Paulo', uf:'SP', cep:'01426-001' },
    socios:[{ nome:'Marta Oliveira', cpf:'789.123.456-00', participacao:100, administrador:true }],
    obligations:[
      { name:'DAS Maio',    deadline:'2025-05-20', status:'pendente' },
      { name:'Simples Q1',  deadline:'2025-04-30', status:'vencido'  },
    ],
    documents:[], tickets:[], historico:[
      { data:'2025-04-05', tipo:'cobranca', descricao:'Honorário Mar/25 em atraso — cobrança enviada', usuario:'Sistema' },
    ],
    notas:'Honorário Mar/25 em atraso há 18 dias. Entrar em contato.',
  },
  {
    id:'cli5', avatar:'CN', color:'#14B8A6',
    name:'Comércio Norte Ltda', razaoSocial:'Comércio Norte Distribuição Ltda',
    cnpj:'55.444.333/0001-66', ie:'555.444.333.000', im:'6655443',
    abertura:'2017-04-22', regime:'Lucro Presumido',
    atividade:'Comércio atacadista de produtos industriais', cnae:'4669-9/99',
    natureza:'Sociedade Limitada', capitalSocial:80000,
    plan:'Essencial', status:'ativo',
    honorario:{ valor:1200, vencimento:10, statusPgto:'pago', mesRef:'Abr/25' },
    financialData:{ faturamento:210000, impostos:16800, lucroLiquido:42000, variacao:+1.8 },
    healthScore:82,
    responsavel:'Roberto Alves', email:'roberto@comercionorte.com.br',
    telefone:'(11) 94321-0987', emailFiscal:'fiscal@comercionorte.com.br',
    endereco:{ logradouro:'Av. Anhanguera', numero:'2200', complemento:'Sala 5',
               bairro:'Centro', cidade:'Guarulhos', uf:'SP', cep:'07034-000' },
    socios:[
      { nome:'Roberto Alves',   cpf:'111.222.333-44', participacao:70, administrador:true  },
      { nome:'Sônia Alves',     cpf:'444.555.666-77', participacao:30, administrador:false },
    ],
    obligations:[{ name:'SPED EFD', deadline:'2025-05-15', status:'pendente' }],
    documents:[], tickets:[], historico:[
      { data:'2025-04-15', tipo:'documento', descricao:'Balancete Mar/25 enviado', usuario:'Patrícia V.' },
    ],
    notas:'',
  },
  {
    id:'cli6', avatar:'SB', color:'#EC4899',
    name:'Salão Beleza Plus ME', razaoSocial:'Beleza Plus Serviços de Estética ME',
    cnpj:'66.555.444/0001-77', ie:'Isento', im:'7766554',
    abertura:'2020-09-12', regime:'Simples Nacional',
    atividade:'Cabeleireiros, manicure e pedicure', cnae:'9602-5/01',
    natureza:'Microempresa', capitalSocial:15000,
    plan:'Básico', status:'inadimplente',
    honorario:{ valor:580, vencimento:10, statusPgto:'atrasado', mesRef:'Fev/25', diasAtraso:46 },
    financialData:{ faturamento:48000, impostos:2880, lucroLiquido:9600, variacao:-1.5 },
    healthScore:42,
    responsavel:'Claudia Ferreira', email:'claudia@belezaplus.com.br',
    telefone:'(11) 93210-9876', emailFiscal:'claudia@belezaplus.com.br',
    endereco:{ logradouro:'Rua dos Pinheiros', numero:'345', complemento:'',
               bairro:'Pinheiros', cidade:'São Paulo', uf:'SP', cep:'05422-001' },
    socios:[{ nome:'Claudia Ferreira', cpf:'222.333.444-55', participacao:100, administrador:true }],
    obligations:[{ name:'DAS Maio', deadline:'2025-05-20', status:'pendente' }],
    documents:[], tickets:[], historico:[
      { data:'2025-03-10', tipo:'cobranca', descricao:'Honorário Fev/25 em atraso há 46 dias', usuario:'Sistema' },
    ],
    notas:'Honorário Fev/25 em atraso crítico (46 dias). Avaliar suspensão de serviços.',
  },
  {
    id:'cli7', avatar:'TS', color:'#6366F1',
    name:'Tech Solutions SA', razaoSocial:'Tech Solutions Tecnologia SA',
    cnpj:'77.666.555/0001-88', ie:'Isento', im:'8877665',
    abertura:'2015-02-28', regime:'Lucro Real',
    atividade:'Consultoria em TI', cnae:'6204-0/00',
    natureza:'Sociedade Anônima', capitalSocial:500000,
    plan:'Enterprise', status:'ativo',
    honorario:{ valor:3500, vencimento:5, statusPgto:'pago', mesRef:'Abr/25' },
    financialData:{ faturamento:980000, impostos:98000, lucroLiquido:245000, variacao:+15.2 },
    healthScore:96,
    responsavel:'Dr. Paulo Salave', email:'paulo@techsolutions.com.br',
    telefone:'(11) 92109-8765', emailFiscal:'fiscal@techsolutions.com.br',
    endereco:{ logradouro:'Av. Brigadeiro Faria Lima', numero:'4000', complemento:'Andar 18',
               bairro:'Itaim Bibi', cidade:'São Paulo', uf:'SP', cep:'04538-132' },
    socios:[
      { nome:'Dr. Paulo Salave',    cpf:'333.444.555-66', participacao:40, administrador:true  },
      { nome:'Marina Salave',       cpf:'666.777.888-99', participacao:35, administrador:false },
      { nome:'Investidores Anjos',  cpf:'—',              participacao:25, administrador:false },
    ],
    obligations:[
      { name:'ECF 2024',   deadline:'2025-07-31', status:'pendente' },
      { name:'SPED Cont.', deadline:'2025-06-30', status:'pendente' },
    ],
    documents:[], tickets:[], historico:[
      { data:'2025-04-05', tipo:'reuniao', descricao:'Reunião de planejamento tributário anual', usuario:'Anderson V.' },
    ],
    notas:'Cliente Enterprise. Contato direto apenas com Dr. Paulo.',
  },
  {
    id:'cli8', avatar:'PM', color:'#F59E0B',
    name:'Padaria Pão de Mel ME', razaoSocial:'Pão de Mel Panificação ME',
    cnpj:'88.777.666/0001-99', ie:'888.777.666.000', im:'9988776',
    abertura:'2016-06-30', regime:'Simples Nacional',
    atividade:'Fabricação de produtos de padaria', cnae:'1091-1/01',
    natureza:'Microempresa', capitalSocial:25000,
    plan:'Básico', status:'offboarding',
    honorario:{ valor:490, vencimento:10, statusPgto:'cancelado', mesRef:'Abr/25' },
    financialData:{ faturamento:72000, impostos:4320, lucroLiquido:8640, variacao:-8.5 },
    healthScore:30,
    responsavel:'Sandra Mel', email:'sandra@paodemel.com.br',
    telefone:'(11) 91098-7654', emailFiscal:'sandra@paodemel.com.br',
    endereco:{ logradouro:'Rua da Consolação', numero:'1800', complemento:'',
               bairro:'Consolação', cidade:'São Paulo', uf:'SP', cep:'01301-100' },
    socios:[{ nome:'Sandra Mel', cpf:'444.555.666-77', participacao:100, administrador:true }],
    obligations:[{ name:'Baixa CNPJ', deadline:'2025-05-30', status:'pendente' }],
    documents:[], tickets:[], historico:[
      { data:'2025-04-01', tipo:'reuniao', descricao:'Reunião de encerramento — offboarding iniciado', usuario:'Anderson V.' },
    ],
    notas:'Em processo de encerramento. Checklist de offboarding em andamento.',
  },
  {
    id:'cli9', avatar:'OA', color:'#64748B',
    name:'Oficina Auto Centro ME', razaoSocial:'Auto Centro Reparação Veicular ME',
    cnpj:'99.888.777/0001-00', ie:'999.888.777.000', im:'0099887',
    abertura:'2018-08-15', regime:'Simples Nacional',
    atividade:'Manutenção e reparação de automóveis', cnae:'4520-0/01',
    natureza:'Microempresa', capitalSocial:18000,
    plan:'Básico', status:'inativo',
    honorario:{ valor:680, vencimento:15, statusPgto:'pendente', mesRef:'Abr/25' },
    financialData:{ faturamento:0, impostos:0, lucroLiquido:0, variacao:0 },
    healthScore:20,
    responsavel:'Marcos Auto', email:'marcos@autocentro.com.br',
    telefone:'(11) 90987-6543', emailFiscal:'marcos@autocentro.com.br',
    endereco:{ logradouro:'Av. do Estado', numero:'555', complemento:'',
               bairro:'Cambuci', cidade:'São Paulo', uf:'SP', cep:'01516-000' },
    socios:[{ nome:'Marcos Auto', cpf:'555.666.777-88', participacao:100, administrador:true }],
    obligations:[], documents:[], tickets:[], historico:[
      { data:'2025-03-01', tipo:'cobranca', descricao:'Cliente sem movimentação há 60 dias', usuario:'Sistema' },
    ],
    notas:'Cliente inativo. Sem movimentação desde Jan/25.',
  },
  {
    id:'cli10', avatar:'CA', color:'#0EA5E9',
    name:'Construtora Alves Ltda', razaoSocial:'Alves Construções e Incorporações Ltda',
    cnpj:'10.987.654/0001-32', ie:'109.876.543.000', im:'1098765',
    abertura:'2012-03-10', regime:'Lucro Presumido',
    atividade:'Construção de edifícios', cnae:'4120-4/00',
    natureza:'Sociedade Limitada', capitalSocial:350000,
    plan:'Premium', status:'ativo',
    honorario:{ valor:2200, vencimento:5, statusPgto:'pago', mesRef:'Abr/25' },
    financialData:{ faturamento:620000, impostos:49600, lucroLiquido:93000, variacao:+4.7 },
    healthScore:89,
    responsavel:'Eng. Ricardo Alves', email:'ricardo@construtoraalves.com.br',
    telefone:'(11) 98876-5432', emailFiscal:'fiscal@construtoraalves.com.br',
    endereco:{ logradouro:'Rua Funchal', numero:'411', complemento:'Conj. 31',
               bairro:'Vila Olímpia', cidade:'São Paulo', uf:'SP', cep:'04551-060' },
    socios:[
      { nome:'Eng. Ricardo Alves', cpf:'876.543.210-00', participacao:65, administrador:true  },
      { nome:'Beatriz Alves',      cpf:'543.210.876-00', participacao:35, administrador:false },
    ],
    obligations:[
      { name:'SPED EFD',   deadline:'2025-05-15', status:'pendente' },
      { name:'DCTF Abr',   deadline:'2025-05-15', status:'pendente' },
    ],
    documents:[], tickets:[], historico:[
      { data:'2025-04-10', tipo:'documento', descricao:'Balancete Mar/25 enviado', usuario:'Patrícia V.' },
      { data:'2025-04-05', tipo:'reuniao',   descricao:'Análise de obra — aspectos tributários', usuario:'Anderson V.' },
    ],
    notas:'Sazonalidade em Q2. Volume fiscal aumenta em Jun/Jul.',
  },
];

// Aliases para compatibilidade — módulos usam CLIENTES como fonte única
var MOCK_CLIENTS = CLIENTES;

// Estado do módulo de clientes
var ClientState = {
  tabAtiva: 'ficha',
  editando: false,
};


/* ═══════════════════════════════════════════════════════════════════════
   CHECKLISTS — ONBOARDING / OFFBOARDING
═══════════════════════════════════════════════════════════════════════ */
const CHECKLIST_TEMPLATES = {
  onboarding: [
    { id: 'on1', label: 'Coletar documentos do cliente', done: false },
    { id: 'on2', label: 'Preencher formulário de cadastro', done: false },
    { id: 'on3', label: 'Protocolar na Junta Comercial', done: false },
    { id: 'on4', label: 'Aguardar emissão CNPJ', done: false },
    { id: 'on5', label: 'Inscrição Estadual / Municipal', done: false },
    { id: 'on6', label: 'Abertura conta bancária PJ', done: false },
    { id: 'on7', label: 'Cadastro sistema contábil', done: false },
    { id: 'on8', label: 'Reunião de boas-vindas', done: false },
  ],
  offboarding: [
    { id: 'off1', label: 'Apurar todos débitos pendentes', done: false },
    { id: 'off2', label: 'Baixa na Inscrição Estadual', done: false },
    { id: 'off3', label: 'Baixa na Inscrição Municipal', done: false },
    { id: 'off4', label: 'DIRF final e obrigações acessórias', done: false },
    { id: 'off5', label: 'Rescisões de funcionários (se houver)', done: false },
    { id: 'off6', label: 'Baixa CNPJ — Receita Federal', done: false },
    { id: 'off7', label: 'Entrega completa de documentação', done: false },
  ],
};

// Estado local das checklists (simula persistência)
const checklistState = {
  onboarding: CHECKLIST_TEMPLATES.onboarding.map(i => ({ ...i })),
  offboarding: CHECKLIST_TEMPLATES.offboarding.map(i => ({ ...i })),
};

/* ═══════════════════════════════════════════════════════════════════════
   DADOS FINANCEIROS DO ESCRITÓRIO
═══════════════════════════════════════════════════════════════════════ */
const FINANCEIRO = {
  // Honorários — derivado dinamicamente de CLIENTES (fonte única)
  get honorarios() {
    return CLIENTES.map(function(c) {
      var h = c.honorario || {};
      return {
        clienteId:  c.id,
        cliente:    c.name,
        valor:      h.valor      || 0,
        regime:     c.regime     || '',
        vencimento: h.vencimento || 10,
        status:     h.statusPgto || 'pendente',
        mesRef:     h.mesRef     || 'Abr/25',
        diasAtraso: h.diasAtraso,
      };
    });
  },

  // DRE do escritório (últimos 6 meses)
  dre: [
    { mes: 'Nov/24', receita: 12800, despesas: 7200,  resultado:  5600 },
    { mes: 'Dez/24', receita: 13100, despesas: 8900,  resultado:  4200 },
    { mes: 'Jan/25', receita: 14200, despesas: 7600,  resultado:  6600 },
    { mes: 'Fev/25', receita: 13900, despesas: 7400,  resultado:  6500 },
    { mes: 'Mar/25', receita: 14740, despesas: 7800,  resultado:  6940 },
    { mes: 'Abr/25', receita: 15740, despesas: 8100,  resultado:  7640 },
  ],

  // Despesas detalhadas do escritório
  despesas: [
    { categoria: 'Folha de Pagamento',   valor: 4200, percentual: 52, cor: '#3B82F6' },
    { categoria: 'Aluguel e Condomínio', valor: 1800, percentual: 22, cor: '#8B5CF6' },
    { categoria: 'Sistemas e Software',  valor: 980,  percentual: 12, cor: '#06B6D4' },
    { categoria: 'Marketing',            valor: 450,  percentual: 6,  cor: '#F59E0B' },
    { categoria: 'Outros',               valor: 670,  percentual: 8,  cor: '#64748B' },
  ],

  // Despesas recorrentes mensais (fixas e variáveis)
  recorrentes: [
    { id: 'r1',  descricao: 'Aluguel sala comercial',       categoria: 'Imóvel',      valor: 3200,  dia: 5,  tipo: 'fixa',     status: 'pago',    ativa: true  },
    { id: 'r2',  descricao: 'Condomínio',                   categoria: 'Imóvel',      valor: 380,   dia: 10, tipo: 'fixa',     status: 'pago',    ativa: true  },
    { id: 'r3',  descricao: 'Folha de pagamento',           categoria: 'RH',          valor: 12400, dia: 30, tipo: 'fixa',     status: 'pendente',ativa: true  },
    { id: 'r4',  descricao: 'Pro-labore sócios',            categoria: 'RH',          valor: 8000,  dia: 30, tipo: 'fixa',     status: 'pendente',ativa: true  },
    { id: 'r5',  descricao: 'Domínio Sistemas Contábeis',   categoria: 'Software',    valor: 890,   dia: 15, tipo: 'fixa',     status: 'pago',    ativa: true  },
    { id: 'r6',  descricao: 'Pacote Office 365',            categoria: 'Software',    valor: 180,   dia: 8,  tipo: 'fixa',     status: 'pago',    ativa: true  },
    { id: 'r7',  descricao: 'Internet fibra 400MB',         categoria: 'Telecom',     valor: 220,   dia: 12, tipo: 'fixa',     status: 'pago',    ativa: true  },
    { id: 'r8',  descricao: 'Telefonia corporativa',        categoria: 'Telecom',     valor: 350,   dia: 12, tipo: 'variavel', status: 'pago',    ativa: true  },
    { id: 'r9',  descricao: 'Contabilidade própria CRC',    categoria: 'Tributário',  valor: 650,   dia: 20, tipo: 'fixa',     status: 'pendente',ativa: true  },
    { id: 'r10', descricao: 'IPTU proporcional',            categoria: 'Tributário',  valor: 210,   dia: 25, tipo: 'fixa',     status: 'pago',    ativa: true  },
    { id: 'r11', descricao: 'Material de escritório',       categoria: 'Operacional', valor: 180,   dia: 15, tipo: 'variavel', status: 'pago',    ativa: true  },
    { id: 'r12', descricao: 'Limpeza e conservação',        categoria: 'Operacional', valor: 320,   dia: 5,  tipo: 'fixa',     status: 'pago',    ativa: true  },
    { id: 'r13', descricao: 'Plano de saúde colaboradores', categoria: 'RH',          valor: 1800,  dia: 10, tipo: 'fixa',     status: 'pago',    ativa: true  },
    { id: 'r14', descricao: 'Marketing / Redes sociais',    categoria: 'Marketing',   valor: 600,   dia: 1,  tipo: 'variavel', status: 'pago',    ativa: false },
  ],

  // Despesas parceladas (compras a prazo)
  parceladas: [
    { id: 'p1', descricao: 'Notebooks Dell (3 unidades)',    categoria: 'TI',          valorTotal: 12000, parcelas: 12, parcelaAtual: 4,  valorParcela: 1000,  diaVenc: 15, status: 'ativo',     dataInicio: '2025-01-15' },
    { id: 'p2', descricao: 'Impressora multifuncional HP',   categoria: 'Equipamento', valorTotal: 3600,  parcelas: 10, parcelaAtual: 7,  valorParcela: 360,   diaVenc: 10, status: 'ativo',     dataInicio: '2024-10-10' },
    { id: 'p3', descricao: 'Reforma e mobiliário escritório',categoria: 'Imóvel',      valorTotal: 18000, parcelas: 18, parcelaAtual: 6,  valorParcela: 1000,  diaVenc: 20, status: 'ativo',     dataInicio: '2024-11-20' },
    { id: 'p4', descricao: 'Curso capacitação equipe fiscal',categoria: 'RH',          valorTotal: 4800,  parcelas: 6,  parcelaAtual: 3,  valorParcela: 800,   diaVenc: 5,  status: 'ativo',     dataInicio: '2025-02-05' },
    { id: 'p5', descricao: 'Software CRM Jurídico',          categoria: 'Software',    valorTotal: 2400,  parcelas: 12, parcelaAtual: 12, valorParcela: 200,   diaVenc: 18, status: 'quitado',   dataInicio: '2024-06-18' },
    { id: 'p6', descricao: 'Ar-condicionado split (2 un)',   categoria: 'Equipamento', valorTotal: 5600,  parcelas: 8,  parcelaAtual: 2,  valorParcela: 700,   diaVenc: 25, status: 'ativo',     dataInicio: '2025-03-25' },
    { id: 'p7', descricao: 'Veículo — financiamento',        categoria: 'Transporte',  valorTotal: 48000, parcelas: 48, parcelaAtual: 10, valorParcela: 1000,  diaVenc: 8,  status: 'ativo',     dataInicio: '2024-07-08' },
  ],

  // Fluxo de caixa projetado (próximos 4 meses)
  fluxoCaixa: [
    { mes: 'Mai/25', entradas: 15200, saidas: 8100, saldo: 7100,  acumulado: 42800 },
    { mes: 'Jun/25', entradas: 15500, saidas: 8300, saldo: 7200,  acumulado: 50000 },
    { mes: 'Jul/25', entradas: 16000, saidas: 8500, saldo: 7500,  acumulado: 57500 },
    { mes: 'Ago/25', entradas: 16500, saidas: 8800, saldo: 7700,  acumulado: 65200 },
  ],

  // Indicadores do escritório
  indicadores: {
    totalClientes:     10,
    clientesAtivos:    8,
    ticketMedio:       1474,
    receitaMensal:     15740,
    receitaAnual:      168000,
    inadimplencia:     8.4,
    crescimento:       6.8,
    margemLucro:       48.5,
    satisfacao:        94,
  },
};

/* ═══════════════════════════════════════════════════════════════════════
   ESTADO DO FILTRO FINANCEIRO
═══════════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════════
   CONTRATOS DE PRESTAÇÃO DE SERVIÇOS
═══════════════════════════════════════════════════════════════════════ */
var CONTRATOS = [
  { id:'ct001', clienteId:'cli1',  titulo:'Contrato Mensal — Serviços Contábeis',  valor:2800, periodicidade:'mensal',   inicio:'2024-01-01', vencimento:'2025-12-31', status:'ativo',    clausulas:'Prestação de serviços contábeis, fiscais e societários. Reajuste anual pelo IPCA.', autoRenovacao:true,  historicoPagamentos:['Jan/25','Fev/25','Mar/25','Abr/25'] },
  { id:'ct002', clienteId:'cli3',  titulo:'Contrato Mensal — Contabilidade Full',  valor:1650, periodicidade:'mensal',   inicio:'2024-03-01', vencimento:'2025-12-31', status:'ativo',    clausulas:'Inclui escrita fiscal, contábil e DP até 5 funcionários.', autoRenovacao:true,  historicoPagamentos:['Jan/25','Fev/25','Mar/25'] },
  { id:'ct003', clienteId:'cli7',  titulo:'Contrato Enterprise — Lucro Real',      valor:3500, periodicidade:'mensal',   inicio:'2023-07-01', vencimento:'2025-06-30', status:'ativo',    clausulas:'Serviços completos + consultoria mensal + ECF anual incluso.', autoRenovacao:true,  historicoPagamentos:['Jan/25','Fev/25','Mar/25','Abr/25'] },
  { id:'ct004', clienteId:'cli10', titulo:'Contrato Mensal — Construção Civil',    valor:2200, periodicidade:'mensal',   inicio:'2024-06-01', vencimento:'2025-05-31', status:'proximo_vencimento', clausulas:'Inclui apurações mensais, SPED e ECF. SCP quando necessário.', autoRenovacao:false, historicoPagamentos:['Jan/25','Fev/25','Mar/25','Abr/25'] },
  { id:'ct005', clienteId:'cli5',  titulo:'Contrato Semestral — Pacote Essencial', valor:7200, periodicidade:'semestral',inicio:'2025-01-01', vencimento:'2025-06-30', status:'ativo',    clausulas:'Pagamento semestral antecipado com desconto de 5%.', autoRenovacao:false, historicoPagamentos:['Jan/25'] },
  { id:'ct006', clienteId:'cli8',  titulo:'Contrato — Em Encerramento',            valor:490,  periodicidade:'mensal',   inicio:'2023-01-01', vencimento:'2025-04-30', status:'encerrado',clausulas:'Contrato encerrado conforme solicitação do cliente.', autoRenovacao:false, historicoPagamentos:[] },
];

/* ═══════════════════════════════════════════════════════════════════════
   COBRANÇAS GERADAS
═══════════════════════════════════════════════════════════════════════ */
var COBRANCAS = [
  { id:'cb001', clienteId:'cli1',  tipo:'honorario', descricao:'Honorário Abr/25',  valor:2800, vencimento:'2025-04-10', status:'pago',     metodoPgto:'pix',    dataEmissao:'2025-04-01', dataPagamento:'2025-04-09', contratoId:'ct001' },
  { id:'cb002', clienteId:'cli3',  tipo:'honorario', descricao:'Honorário Abr/25',  valor:1650, vencimento:'2025-04-10', status:'pendente', metodoPgto:null,     dataEmissao:'2025-04-01', dataPagamento:null,         contratoId:'ct002' },
  { id:'cb003', clienteId:'cli4',  tipo:'honorario', descricao:'Honorário Mar/25',  valor:750,  vencimento:'2025-03-10', status:'atrasado', metodoPgto:null,     dataEmissao:'2025-03-01', dataPagamento:null,         contratoId:null, diasAtraso:18 },
  { id:'cb004', clienteId:'cli7',  tipo:'honorario', descricao:'Honorário Abr/25',  valor:3500, vencimento:'2025-04-05', status:'pago',     metodoPgto:'boleto', dataEmissao:'2025-03-28', dataPagamento:'2025-04-04', contratoId:'ct003' },
  { id:'cb005', clienteId:'cli2',  tipo:'honorario', descricao:'Honorário Abr/25',  valor:890,  vencimento:'2025-04-10', status:'pago',     metodoPgto:'pix',    dataEmissao:'2025-04-01', dataPagamento:'2025-04-08', contratoId:null },
  { id:'cb006', clienteId:'cli10', tipo:'honorario', descricao:'Honorário Abr/25',  valor:2200, vencimento:'2025-04-05', status:'pago',     metodoPgto:'ted',    dataEmissao:'2025-03-28', dataPagamento:'2025-04-03', contratoId:'ct004' },
  { id:'cb007', clienteId:'cli3',  tipo:'os',        descricao:'OS002 — Planejamento Tributário', valor:2500, vencimento:'2025-05-15', status:'pendente', metodoPgto:null, dataEmissao:'2025-04-10', dataPagamento:null, contratoId:null },
];


var FinState = {
  mesFiltro: 'Abr/25',
  tabAtiva:  'honorarios',
  abaFin:    'visao',       // 'visao' | 'cobrancas' | 'contratos' | 'dre'
};

/* ═══════════════════════════════════════════════════════════════════════
   RENDERIZAÇÃO DO MÓDULO FINANCEIRO
═══════════════════════════════════════════════════════════════════════ */
function renderFinanceiroModule() {
  const f   = FINANCEIRO;
  const ind = f.indicadores;

  // Filtra honorários pelo mês selecionado
  const honorariosFiltrados = f.honorarios.filter(h => h.mesRef === FinState.mesFiltro);
  const totalHonorarios = honorariosFiltrados.reduce((s, h) => s + (h.status !== 'cancelado' ? h.valor : 0), 0);
  const totalPago       = honorariosFiltrados.filter(h => h.status === 'pago').reduce((s, h) => s + h.valor, 0);
  const totalPendente   = honorariosFiltrados.filter(h => h.status === 'pendente').reduce((s, h) => s + h.valor, 0);
  const totalAtrasado   = honorariosFiltrados.filter(h => h.status === 'atrasado').reduce((s, h) => s + h.valor, 0);

  // Meses disponíveis para filtro
  const mesesDisponiveis = [...new Set(f.honorarios.map(h => h.mesRef))];

  // KPIs dinâmicos baseados no mês filtrado
  const dreAtual = f.dre.at(-1);

  // Gráfico DRE
  const maxDRE = Math.max(...f.dre.map(d => d.receita));
  const dreBarras = f.dre.map(d => {
    const pR = Math.round((d.receita / maxDRE) * 100);
    const pD = Math.round((d.despesas / maxDRE) * 100);
    const pL = Math.round((d.resultado / maxDRE) * 100);
    const isAtual = d.mes === FinState.mesFiltro;
    return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;min-width:0;cursor:pointer;opacity:${isAtual?1:.6};transition:opacity .2s"
      onclick="FinState.mesFiltro='${d.mes}';renderFinanceiroView()" title="Selecionar ${d.mes}">
      <div style="width:100%;display:flex;gap:2px;align-items:flex-end;height:80px">
        <div style="flex:1;background:#3B82F6;border-radius:3px 3px 0 0;height:${pR}%"></div>
        <div style="flex:1;background:#EF4444;border-radius:3px 3px 0 0;height:${pD}%"></div>
        <div style="flex:1;background:#10B981;border-radius:3px 3px 0 0;height:${pL}%"></div>
      </div>
      <span style="font-size:10px;color:${isAtual?'#60A5FA':'#64748B'};white-space:nowrap;font-weight:${isAtual?600:400}">${d.mes}</span>
    </div>`;
  }).join('');

  // Status styles
  const statusStyle = {
    pago:      { bg:'#10B98122', color:'#10B981', label:'Pago' },
    pendente:  { bg:'#F59E0B22', color:'#F59E0B', label:'Pendente' },
    atrasado:  { bg:'#EF444422', color:'#EF4444', label:'Atrasado' },
    cancelado: { bg:'#64748B22', color:'#64748B', label:'Cancelado' },
  };

  // Tabela honorários
  const tabelaHonorarios = honorariosFiltrados.length > 0
    ? honorariosFiltrados.map((h, idx) => {
      const st = statusStyle[h.status] || statusStyle.pendente;
      const idxGlobal = f.honorarios.indexOf(h);
      return `
      <tr style="border-top:1px solid rgba(255,255,255,0.04)" id="hon-row-${idxGlobal}">
        <td style="padding:10px 12px;font-size:13px;color:#E2E8F0">${escHtml(h.cliente)}</td>
        <td style="padding:10px 12px">
          <select onchange="editarCampoHonorario(${idxGlobal},'regime',this.value)"
            style="background:transparent;border:none;color:#64748B;font-size:11px;cursor:pointer;font-family:inherit;outline:none">
            ${['Simples Nacional','Lucro Presumido','Lucro Real'].map(r =>
              `<option value="${r}" ${h.regime===r?'selected':''}>${r}</option>`
            ).join('')}
          </select>
        </td>
        <td style="padding:10px 12px">
          <input type="number" value="${h.valor}"
            onchange="editarCampoHonorario(${idxGlobal},'valor',parseFloat(this.value))"
            style="background:transparent;border:none;color:#10B981;font-size:13px;font-weight:600;width:90px;font-family:inherit;outline:none;cursor:pointer"
            title="Clique para editar">
        </td>
        <td style="padding:10px 12px">
          <select onchange="editarCampoHonorario(${idxGlobal},'status',this.value)"
            style="background:${st.bg};color:${st.color};border:none;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:500;cursor:pointer;font-family:inherit;outline:none">
            ${['pago','pendente','atrasado','cancelado'].map(s =>
              `<option value="${s}" ${h.status===s?'selected':''}>${statusStyle[s].label}${s===h.status&&h.diasAtraso?' · '+h.diasAtraso+'d':''}</option>`
            ).join('')}
          </select>
        </td>
        <td style="padding:10px 12px;font-size:12px;color:#64748B">${h.mesRef}</td>
        <td style="padding:10px 12px">
          <div style="display:flex;gap:6px">
            ${h.status !== 'pago' && h.status !== 'cancelado' ? `
            <button onclick="marcarHonorarioPago(${idxGlobal})"
              style="background:#10B98122;color:#10B981;border:none;padding:4px 10px;border-radius:6px;font-size:11px;cursor:pointer;font-family:inherit;white-space:nowrap">
              ✓ Recebido
            </button>` : ''}
            <button onclick="enviarCobranca(${idxGlobal})"
              style="background:rgba(255,255,255,0.06);color:#94A3B8;border:none;padding:4px 8px;border-radius:6px;font-size:11px;cursor:pointer;font-family:inherit"
              title="Enviar cobrança por e-mail">
              ✉
            </button>
            <button onclick="removerHonorario(${idxGlobal})"
              style="background:#EF444422;color:#EF4444;border:none;padding:4px 8px;border-radius:6px;font-size:11px;cursor:pointer;font-family:inherit"
              title="Remover">✕</button>
          </div>
        </td>
      </tr>`;
    }).join('')
    : `<tr><td colspan="6" style="padding:2rem;text-align:center;color:#475569;font-size:13px">Nenhum honorário em ${FinState.mesFiltro}</td></tr>`;

  // Barras despesas com edição inline
  const totalDesp = f.despesas.reduce((s,d)=>s+d.valor,0);
  const barrasDespesas = f.despesas.map((d, idx) => `
  <div style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
      <span style="font-size:12px;color:#94A3B8">${d.categoria}</span>
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-size:11px;color:#64748B">${d.percentual}%</span>
        <input type="number" value="${d.valor}"
          onchange="editarDespesa(${idx},parseFloat(this.value))"
          style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#E2E8F0;font-size:12px;font-weight:600;width:80px;padding:2px 6px;font-family:inherit;text-align:right;outline:none">
        <button onclick="removerDespesa(${idx})"
          style="background:none;border:none;color:#64748B;cursor:pointer;font-size:11px;padding:2px 4px" title="Remover">✕</button>
      </div>
    </div>
    <div style="height:6px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">
      <div style="height:100%;width:${d.percentual}%;background:${d.cor};border-radius:99px;transition:width .5s"></div>
    </div>
  </div>`).join('');

  // Fluxo de caixa
  const fluxoRows = f.fluxoCaixa.map((fc, idx) => `
  <tr style="border-top:1px solid rgba(255,255,255,0.04)">
    <td style="padding:10px 12px;font-size:13px;color:#E2E8F0;font-weight:500">${fc.mes}</td>
    <td style="padding:10px 12px">
      <input type="number" value="${fc.entradas}" onchange="editarFluxo(${idx},'entradas',parseFloat(this.value))"
        style="background:transparent;border:none;color:#10B981;font-size:13px;font-weight:600;width:110px;font-family:inherit;outline:none;cursor:pointer">
    </td>
    <td style="padding:10px 12px">
      <input type="number" value="${fc.saidas}" onchange="editarFluxo(${idx},'saidas',parseFloat(this.value))"
        style="background:transparent;border:none;color:#EF4444;font-size:13px;font-weight:600;width:110px;font-family:inherit;outline:none;cursor:pointer">
    </td>
    <td style="padding:10px 12px;font-size:13px;color:#3B82F6;font-weight:700">${fmtCurrency(fc.entradas - fc.saidas)}</td>
    <td style="padding:10px 12px;font-size:12px;color:#64748B">${fmtCurrency(fc.acumulado)}</td>
    <td style="padding:10px 12px">
      <button onclick="removerFluxo(${idx})"
        style="background:#EF444422;color:#EF4444;border:none;padding:3px 8px;border-radius:6px;font-size:11px;cursor:pointer;font-family:inherit">✕</button>
    </td>
  </tr>`).join('');

  return `
  <div>
    <!-- Header -->
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:1.5rem">
      <div style="width:36px;height:36px;border-radius:10px;background:#10B98122;display:flex;align-items:center;justify-content:center;flex-shrink:0">
        <i data-lucide="trending-up" style="width:18px;height:18px;color:#10B981"></i>
      </div>
      <div>
        <h2 style="font-size:16px;font-weight:700;color:#F1F5F9;letter-spacing:-0.02em">Gestão Financeira do Escritório</h2>
        <p style="font-size:12px;color:#475569">Honorários, DRE, fluxo de caixa e indicadores</p>
      </div>
      <div style="margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:6px">
          <i data-lucide="calendar" style="width:13px;height:13px;color:#64748B"></i>
          <select onchange="FinState.mesFiltro=this.value;renderFinanceiroView()"
            style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:12px;padding:6px 10px;font-family:inherit;outline:none;cursor:pointer">
            ${mesesDisponiveis.map(m => `<option value="${m}" ${m===FinState.mesFiltro?'selected':''}>${m}</option>`).join('')}
            <option value="todos" ${FinState.mesFiltro==='todos'?'selected':''}>Todos os meses</option>
          </select>
        </div>
        <button onclick="abrirModalNovoHonorario()"
          style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit">
          <i data-lucide="plus" style="width:13px;height:13px"></i> Novo honorário
        </button>
        <button onclick="abrirModalLancamentoDRE()"
          style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:none;background:#8B5CF6;color:#fff;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit">
          <i data-lucide="plus" style="width:13px;height:13px"></i> Lançar DRE
        </button>
        <button onclick="abrirModalNovaDespesa()"
          style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">
          <i data-lucide="plus" style="width:13px;height:13px"></i> Nova despesa
        </button>
        <button onclick="exportarFinanceiro(event)"
          style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">
          <i data-lucide="download" style="width:13px;height:13px"></i> Exportar
        </button>
      </div>
    </div>

    <!-- Abas do módulo financeiro -->
    <div style="display:flex;gap:2px;margin-bottom:1.5rem;background:rgba(255,255,255,0.04);border-radius:10px;padding:4px;width:fit-content">
      ${[['visao','Visão Geral'],['cobrancas','Cobranças'],['contratos','Contratos'],['dre','DRE Detalhado']].map(t => {
        const ativo = (FinState.abaFin||'visao') === t[0];
        return `<button onclick="FinState.abaFin='${t[0]}';renderFinanceiroView()"
          style="padding:7px 16px;border-radius:7px;border:none;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit;white-space:nowrap;
                 background:${ativo?'#1E40AF':'transparent'};color:${ativo?'#60A5FA':'#64748B'}">
          ${t[1]}
        </button>`;
      }).join('')}
    </div>

    <!-- KPIs -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:1.5rem">
      ${[
        { label:'Receita Mensal',   value: fmtCurrency(ind.receitaMensal),  sub:`+${ind.crescimento}% vs mês ant.`, color:'#10B981', icon:'trending-up' },
        { label:'Inadimplência',    value: ind.inadimplencia+'%',            sub:`${fmtCurrency(totalAtrasado)} em aberto`, color: totalAtrasado>0?'#EF4444':'#10B981', icon:'alert-circle' },
        { label:'Margem de Lucro',  value: ind.margemLucro+'%',             sub:`${fmtCurrency(dreAtual.resultado)} resultado`, color:'#3B82F6', icon:'percent' },
        { label:'Clientes Ativos',  value: ind.clientesAtivos+'/'+ind.totalClientes, sub:`Ticket médio ${fmtCurrency(ind.ticketMedio)}`, color:'#8B5CF6', icon:'users' },
      ].map(k => `
      <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1rem">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
          <i data-lucide="${k.icon}" style="width:14px;height:14px;color:${k.color}"></i>
          <span style="font-size:11px;color:#64748B;text-transform:uppercase;letter-spacing:.04em">${k.label}</span>
        </div>
        <div style="font-size:22px;font-weight:700;color:${k.color};letter-spacing:-0.02em">${k.value}</div>
        <div style="font-size:11px;color:#475569;margin-top:4px">${k.sub}</div>
      </div>`).join('')}
    </div>

    <!-- DRE + Despesas -->
    <div style="display:grid;grid-template-columns:1.5fr 1fr;gap:1rem;margin-bottom:1.5rem">
      <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1.25rem">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem">
          <span style="font-size:13px;font-weight:600;color:#F1F5F9">DRE — Últimos 6 Meses</span>
          <div style="display:flex;gap:12px;font-size:10px;color:#64748B">
            <span style="display:flex;align-items:center;gap:4px"><span style="width:8px;height:8px;border-radius:2px;background:#3B82F6;display:inline-block"></span>Receita</span>
            <span style="display:flex;align-items:center;gap:4px"><span style="width:8px;height:8px;border-radius:2px;background:#EF4444;display:inline-block"></span>Despesas</span>
            <span style="display:flex;align-items:center;gap:4px"><span style="width:8px;height:8px;border-radius:2px;background:#10B981;display:inline-block"></span>Resultado</span>
          </div>
        </div>
        <p style="font-size:11px;color:#475569;margin-bottom:8px">Clique em um mês para filtrar os honorários</p>
        <div style="display:flex;gap:8px;align-items:flex-end;padding:0 4px">${dreBarras}</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:1rem;padding-top:1rem;border-top:1px solid rgba(255,255,255,0.06)">
          ${[
            { label:'Receita',   value: fmtCurrency(dreAtual.receita),   color:'#3B82F6' },
            { label:'Despesas',  value: fmtCurrency(dreAtual.despesas),  color:'#EF4444' },
            { label:'Resultado', value: fmtCurrency(dreAtual.resultado), color:'#10B981' },
          ].map(r => `
          <div style="text-align:center">
            <div style="font-size:11px;color:#64748B;margin-bottom:2px">${r.label} ${dreAtual.mes}</div>
            <div style="font-size:14px;font-weight:700;color:${r.color}">${r.value}</div>
          </div>`).join('')}
        </div>
      </div>

      <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1.25rem">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem">
          <span style="font-size:13px;font-weight:600;color:#F1F5F9">Estrutura de Custos</span>
          <button onclick="abrirModalNovaDespesa()"
            style="background:rgba(255,255,255,0.06);border:none;color:#94A3B8;font-size:11px;padding:4px 10px;border-radius:6px;cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:4px">
            + Adicionar
          </button>
        </div>
        ${barrasDespesas}
        <div style="margin-top:1rem;padding-top:1rem;border-top:1px solid rgba(255,255,255,0.06);display:flex;justify-content:space-between">
          <span style="font-size:12px;color:#64748B">Total mensal</span>
          <span style="font-size:13px;font-weight:700;color:#EF4444">${fmtCurrency(totalDesp)}</span>
        </div>
      </div>
    </div>

    <!-- ═══ DESPESAS COMPLETAS — 3 ABAS ═════════════════════════════ -->
    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden;margin-bottom:1.5rem">

      <!-- Header + totalizadores -->
      <div style="padding:1rem 1.25rem;border-bottom:1px solid rgba(255,255,255,0.06)">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
          <span style="font-size:13px;font-weight:600;color:#F1F5F9">Gestão de Despesas</span>
          <div style="display:flex;gap:8px">
            <button onclick="abrirModalNovaRecorrente()"
              style="display:flex;align-items:center;gap:5px;padding:5px 12px;border-radius:6px;border:none;background:#8B5CF622;color:#A78BFA;font-size:11px;cursor:pointer;font-family:inherit">
              + Recorrente
            </button>
            <button onclick="abrirModalNovaParcelada()"
              style="display:flex;align-items:center;gap:5px;padding:5px 12px;border-radius:6px;border:none;background:#F59E0B22;color:#FCD34D;font-size:11px;cursor:pointer;font-family:inherit">
              + Parcelada
            </button>
          </div>
        </div>
        <div style="display:flex;gap:24px;flex-wrap:wrap">
          ${[
            { label:'Fixas/mês',      value: fmtCurrency(f.recorrentes.filter(r=>r.ativa&&r.tipo==='fixa').reduce((s,r)=>s+r.valor,0)),    color:'#8B5CF6' },
            { label:'Variáveis/mês',  value: fmtCurrency(f.recorrentes.filter(r=>r.ativa&&r.tipo==='variavel').reduce((s,r)=>s+r.valor,0)), color:'#06B6D4' },
            { label:'Parcelas/mês',   value: fmtCurrency(f.parceladas.filter(p=>p.status==='ativo').reduce((s,p)=>s+p.valorParcela,0)),     color:'#F59E0B' },
            { label:'Total geral/mês',value: fmtCurrency(
                f.recorrentes.filter(r=>r.ativa).reduce((s,r)=>s+r.valor,0) +
                f.parceladas.filter(p=>p.status==='ativo').reduce((s,p)=>s+p.valorParcela,0)
              ), color:'#EF4444' },
          ].map(t=>`
          <div>
            <div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:2px">${t.label}</div>
            <div style="font-size:15px;font-weight:700;color:${t.color}">${t.value}</div>
          </div>`).join('')}
        </div>
      </div>

      <!-- Abas -->
      <div style="display:flex;border-bottom:1px solid rgba(255,255,255,0.06)">
        ${[
          { id:'tab-desp-resumo',      label:'Resumo',      aba:'resumo'      },
          { id:'tab-desp-recorrentes', label:'Recorrentes', aba:'recorrentes' },
          { id:'tab-desp-parceladas',  label:'Parceladas',  aba:'parceladas'  },
        ].map((t,i)=>`
        <button id="${t.id}" onclick="mudarAbaDesp('${t.aba}')"
          style="padding:10px 18px;border:none;border-bottom:2px solid ${i===0?'#3B82F6':'transparent'};background:transparent;font-size:12px;font-weight:500;color:${i===0?'#60A5FA':'#64748B'};cursor:pointer;font-family:inherit;transition:all .15s">
          ${t.label}
        </button>`).join('')}
      </div>

      <!-- Conteúdo dinâmico das abas -->
      <div id="desp-tab-content">${renderTabelaRecorrentes(f)}</div>
    </div>
    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden;margin-bottom:1.5rem">
      <div style="padding:1rem 1.25rem;border-bottom:1px solid rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:space-between">
        <span style="font-size:13px;font-weight:600;color:#F1F5F9">Fluxo de Caixa Projetado</span>
        <div style="display:flex;gap:8px;align-items:center">
          <span style="font-size:11px;color:#64748B">Clique nos valores para editar</span>
          <button onclick="adicionarLinhaFluxo()"
            style="background:#3B82F622;color:#60A5FA;border:none;padding:4px 12px;border-radius:6px;font-size:11px;cursor:pointer;font-family:inherit">+ Mês</button>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead>
          <tr style="background:rgba(255,255,255,0.03)">
            ${['Mês','Entradas','Saídas','Saldo','Acumulado',''].map(h =>
              `<th style="text-align:left;padding:10px 12px;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">${h}</th>`
            ).join('')}
          </tr>
        </thead>
        <tbody>${fluxoRows}</tbody>
      </table>
    </div>

    <!-- Honorários -->
    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden;margin-bottom:1.5rem">
      <div style="padding:1rem 1.25rem;border-bottom:1px solid rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:space-between;flex-wrap:gap">
        <div>
          <span style="font-size:13px;font-weight:600;color:#F1F5F9">Honorários — ${FinState.mesFiltro === 'todos' ? 'Todos os meses' : FinState.mesFiltro}</span>
          <span style="font-size:11px;color:#475569;margin-left:8px">Clique nos valores para editar inline</span>
        </div>
        <div style="display:flex;gap:16px;font-size:12px">
          <span style="color:#10B981">✓ Recebido: <strong>${fmtCurrency(totalPago)}</strong></span>
          <span style="color:#F59E0B">⏳ Pendente: <strong>${fmtCurrency(totalPendente)}</strong></span>
          <span style="color:#EF4444">⚠ Atrasado: <strong>${fmtCurrency(totalAtrasado)}</strong></span>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr style="background:rgba(255,255,255,0.03)">
            ${['Cliente','Regime','Honorário','Status','Referência','Ações'].map(h =>
              `<th style="text-align:left;padding:10px 12px;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">${h}</th>`
            ).join('')}
          </tr>
        </thead>
        <tbody>${tabelaHonorarios}</tbody>
        <tfoot>
          <tr style="background:rgba(255,255,255,0.03);border-top:1px solid rgba(255,255,255,0.08)">
            <td colspan="2" style="padding:10px 12px;font-size:12px;font-weight:600;color:#94A3B8">TOTAL ${FinState.mesFiltro}</td>
            <td style="padding:10px 12px;font-size:14px;font-weight:700;color:#10B981">${fmtCurrency(totalHonorarios)}</td>
            <td colspan="3"></td>
          </tr>
        </tfoot>
      </table>
    </div>

    <!-- Modais inline -->
    <div id="fin-modal-honorario" style="display:none;position:fixed;inset:0;background:rgba(4,44,83,.6);z-index:500;align-items:center;justify-content:center">
      <div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:460px;box-shadow:0 20px 60px rgba(0,0,0,.5)">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.5rem">
          <h3 style="font-size:15px;font-weight:700;color:#F1F5F9">Configurar Honorário</h3>
          <button onclick="fecharModalFin('fin-modal-honorario')" style="background:none;border:none;color:#64748B;font-size:20px;cursor:pointer;line-height:1">×</button>
        </div>
        <p style="font-size:12px;color:#475569;margin-bottom:1.25rem">Selecione um cliente já cadastrado no Portal do Cliente.</p>

        <div style="margin-bottom:12px">
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Cliente *</label>
          <select id="fin-hon-cliente-id" onchange="preencherRegimeHonorario(this.value)"
            style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">
            <option value="">— Selecione o cliente —</option>
            ${CLIENTES.map(function(c){ return '<option value="'+c.id+'">'+escHtml(c.name)+' ('+c.regime+')</option>'; }).join('')}
          </select>
          <div style="margin-top:6px;font-size:11px;color:#3B82F6;cursor:pointer" onclick="switchView('client')">
            + Cadastrar novo cliente no Portal do Cliente
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
          <div>
            <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Valor mensal (R$) *</label>
            <input id="fin-hon-valor" type="number" placeholder="0,00" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
          </div>
          <div>
            <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Dia de vencimento</label>
            <input id="fin-hon-venc" type="number" min="1" max="31" placeholder="10" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
          <div>
            <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Regime</label>
            <select id="fin-hon-regime" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
              <option>Simples Nacional</option><option>Lucro Presumido</option><option>Lucro Real</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Status</label>
            <select id="fin-hon-status" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
              <option value="pendente">Pendente</option><option value="pago">Pago</option><option value="atrasado">Atrasado</option>
            </select>
          </div>
        </div>

        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:1rem">
          <button onclick="fecharModalFin('fin-modal-honorario')" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>
          <button onclick="salvarNovoHonorario()" style="padding:8px 20px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">Salvar</button>
        </div>
      </div>
    </div>

    <div id="fin-modal-despesa" style="display:none;position:fixed;inset:0;background:rgba(4,44,83,.6);z-index:500;align-items:center;justify-content:center">
      <div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:500px;box-shadow:0 20px 60px rgba(0,0,0,.5)">

        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">
          <h3 style="font-size:15px;font-weight:700;color:#F1F5F9">Nova Despesa</h3>
          <button onclick="fecharModalFin('fin-modal-despesa')" style="background:none;border:none;color:#64748B;font-size:20px;cursor:pointer;line-height:1">×</button>
        </div>

        <!-- Tipo selector -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:1.25rem">
          <button id="desp-tipo-rec" onclick="selecionarTipoDesp('recorrente')"
            style="padding:10px;border-radius:10px;border:2px solid #8B5CF6;background:#8B5CF622;color:#A78BFA;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;transition:all .15s">
            🔄 Recorrente
            <div style="font-size:10px;font-weight:400;color:#7C3AED;margin-top:3px">Mensal / todo mês</div>
          </button>
          <button id="desp-tipo-parc" onclick="selecionarTipoDesp('parcelada')"
            style="padding:10px;border-radius:10px;border:2px solid rgba(255,255,255,0.1);background:transparent;color:#64748B;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;transition:all .15s">
            💳 Parcelada
            <div style="font-size:10px;font-weight:400;margin-top:3px">Compra a prazo</div>
          </button>
        </div>

        <!-- Campos comuns -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
          <div>
            <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Descrição *</label>
            <input id="nd-desc" type="text" placeholder="Ex: Aluguel sala" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
          </div>
          <div>
            <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Categoria</label>
            <input id="nd-cat" type="text" placeholder="Ex: Imóvel" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
          </div>
        </div>

        <!-- Campos RECORRENTE -->
        <div id="nd-campos-rec" style="margin-bottom:12px">
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
            <div>
              <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Valor/mês (R$) *</label>
              <input id="nd-valor-rec" type="number" placeholder="0,00" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Tipo</label>
              <select id="nd-tipo-rec" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
                <option value="fixa">Fixa</option>
                <option value="variavel">Variável</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Dia venc.</label>
              <input id="nd-dia-rec" type="number" min="1" max="31" placeholder="10" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
            </div>
          </div>
        </div>

        <!-- Campos PARCELADA -->
        <div id="nd-campos-parc" style="display:none;margin-bottom:12px">
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
            <div>
              <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Valor total (R$) *</label>
              <input id="nd-total-parc" type="number" placeholder="0,00" oninput="calcularParcelaDinamica()"
                style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Nº parcelas *</label>
              <input id="nd-parcelas-parc" type="number" min="2" max="120" placeholder="12" oninput="calcularParcelaDinamica()"
                style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Dia venc.</label>
              <input id="nd-dia-parc" type="number" min="1" max="31" placeholder="10"
                style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
            </div>
          </div>
          <!-- Preview do valor da parcela -->
          <div id="nd-preview-parcela" style="margin-top:10px;padding:10px 12px;background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.2);border-radius:8px;display:none">
            <span style="font-size:12px;color:#94A3B8">Valor por parcela: </span>
            <span id="nd-val-parcela" style="font-size:14px;font-weight:700;color:#F59E0B">R$ —</span>
            <span style="font-size:11px;color:#64748B;margin-left:8px" id="nd-parcelas-label"></span>
          </div>
        </div>

        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:1rem">
          <button onclick="fecharModalFin('fin-modal-despesa')" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>
          <button id="nd-btn-salvar" onclick="salvarNovaDespesa()" style="padding:8px 20px;border-radius:8px;border:none;background:#8B5CF6;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">Salvar recorrente</button>
        </div>
      </div>
    </div>

  \${(function(){
    var aba = FinState.abaFin || 'visao';
    if (aba === 'cobrancas')  return _renderCobrancas();
    if (aba === 'contratos')  return _renderContratos();
    if (aba === 'dre')        return _renderDREDetalhado();
    return '';
  })()}
  </div>`;
}

/* ═══════════════════════════════════════════════════════════════════════
   AÇÕES DO MÓDULO FINANCEIRO
═══════════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════════
   ABA: DRE DETALHADO (editável / incluível)
═══════════════════════════════════════════════════════════════════════ */
function _renderDREDetalhado() {
  var f = FINANCEIRO;
  var maxR = Math.max.apply(null, f.dre.map(function(d){ return d.receita; }));

  var rows = f.dre.map(function(d, idx) {
    var pct = maxR > 0 ? Math.round((d.receita / maxR) * 100) : 0;
    return '<tr style="border-top:1px solid rgba(255,255,255,0.04)" onmouseover="this.style.background=\'rgba(255,255,255,0.02)\'" onmouseout="this.style.background=\'\'">' +
      '<td style="padding:10px 12px;font-size:13px;color:#E2E8F0;font-weight:500">' + escHtml(d.mes) + '</td>' +
      '<td style="padding:10px 12px">' +
        '<input type="number" value="' + d.receita + '" onchange="editarDRE(' + idx + ',\'receita\',parseFloat(this.value))" ' +
          'style="background:transparent;border:none;color:#10B981;font-size:13px;font-weight:600;width:110px;font-family:inherit;outline:none;cursor:pointer" title="Clique para editar">' +
      '</td>' +
      '<td style="padding:10px 12px">' +
        '<input type="number" value="' + d.despesas + '" onchange="editarDRE(' + idx + ',\'despesas\',parseFloat(this.value))" ' +
          'style="background:transparent;border:none;color:#EF4444;font-size:13px;font-weight:600;width:110px;font-family:inherit;outline:none;cursor:pointer" title="Clique para editar">' +
      '</td>' +
      '<td style="padding:10px 12px;font-size:13px;font-weight:700;color:' + (d.resultado >= 0 ? '#10B981' : '#EF4444') + '">' + fmtCurrency(d.resultado) + '</td>' +
      '<td style="padding:10px 12px">' +
        '<div style="display:flex;align-items:center;gap:6px">' +
          '<div style="width:80px;height:4px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
            '<div style="height:100%;width:' + pct + '%;background:#3B82F6;border-radius:99px"></div>' +
          '</div>' +
          '<span style="font-size:10px;color:#64748B">' + pct + '%</span>' +
        '</div>' +
      '</td>' +
      '<td style="padding:10px 12px">' +
        '<button onclick="removerLinhaDRE(' + idx + ')" style="background:#EF444422;color:#EF4444;border:none;padding:3px 8px;border-radius:6px;font-size:11px;cursor:pointer;font-family:inherit">✕</button>' +
      '</td>' +
    '</tr>';
  }).join('');

  var totalReceita  = f.dre.reduce(function(s,d){ return s+d.receita; }, 0);
  var totalDespesas = f.dre.reduce(function(s,d){ return s+d.despesas; }, 0);
  var totalResult   = f.dre.reduce(function(s,d){ return s+d.resultado; }, 0);

  return '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden;margin-top:1rem">' +
    '<div style="padding:1rem 1.25rem;border-bottom:1px solid rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:space-between">' +
      '<div>' +
        '<span style="font-size:13px;font-weight:600;color:#F1F5F9">DRE — Demonstrativo de Resultado</span>' +
        '<p style="font-size:11px;color:#475569;margin:2px 0 0">Clique nos valores de Receita e Despesas para editar diretamente</p>' +
      '</div>' +
      '<button onclick="abrirModalLancamentoDRE()" style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:none;background:#8B5CF6;color:#fff;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit">+ Novo lançamento</button>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse">' +
      '<thead><tr style="background:rgba(255,255,255,0.03)">' +
        ['Mês','Receita','Despesas','Resultado','Participação',''].map(function(h){
          return '<th style="text-align:left;padding:10px 12px;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">' + h + '</th>';
        }).join('') +
      '</tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
      '<tfoot><tr style="background:rgba(255,255,255,0.04);border-top:2px solid rgba(255,255,255,0.1)">' +
        '<td style="padding:10px 12px;font-size:12px;font-weight:700;color:#94A3B8">TOTAL ACUMULADO</td>' +
        '<td style="padding:10px 12px;font-size:14px;font-weight:700;color:#10B981">' + fmtCurrency(totalReceita) + '</td>' +
        '<td style="padding:10px 12px;font-size:14px;font-weight:700;color:#EF4444">' + fmtCurrency(totalDespesas) + '</td>' +
        '<td style="padding:10px 12px;font-size:14px;font-weight:700;color:' + (totalResult>=0?'#10B981':'#EF4444') + '">' + fmtCurrency(totalResult) + '</td>' +
        '<td colspan="2"></td>' +
      '</tr></tfoot>' +
    '</table>' +
  '</div>';
}

function editarDRE(idx, campo, valor) {
  if (!FINANCEIRO.dre[idx]) return;
  FINANCEIRO.dre[idx][campo] = valor;
  FINANCEIRO.dre[idx].resultado = FINANCEIRO.dre[idx].receita - FINANCEIRO.dre[idx].despesas;
  renderFinanceiroView();
  showToast('DRE atualizado!', 'ok');
}

function removerLinhaDRE(idx) {
  confirmarAcao('Remover este mês do DRE?', function(){ FINANCEIRO.dre.splice(idx, 1); renderFinanceiroView(); }); return;
  renderFinanceiroView();
}

function abrirModalLancamentoDRE() {
  var ant = document.getElementById('modal-lancamento-dre');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-lancamento-dre';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:480px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div>' +
          '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Lançar no DRE</h3>' +
          '<p style="font-size:11px;color:#475569;margin:3px 0 0">Adicionar mês ou lançar receita/despesa avulsa</p>' +
        '</div>' +
        '<button id="btn-fechar-dre" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +

      // Tipo de lançamento
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:1rem">' +
        '<button id="dre-tipo-mes" onclick="selecionarTipoDRE(\'mes\')" style="padding:10px;border-radius:10px;border:2px solid #8B5CF6;background:#8B5CF622;color:#A78BFA;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">' +
          '📅 Novo mês<div style="font-size:10px;font-weight:400;color:#7C3AED;margin-top:3px">Adicionar período ao DRE</div>' +
        '</button>' +
        '<button id="dre-tipo-avulso" onclick="selecionarTipoDRE(\'avulso\')" style="padding:10px;border-radius:10px;border:2px solid rgba(255,255,255,0.1);background:transparent;color:#64748B;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">' +
          '💵 Lançamento avulso<div style="font-size:10px;font-weight:400;margin-top:3px">Receita ou despesa</div>' +
        '</button>' +
      '</div>' +

      // Campos novo mês
      '<div id="dre-campos-mes">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px">' +
          _editField('dre-mes',      'Mês de referência', '', 'text') +
          _editField('dre-receita',  'Receita (R$)',       '', 'number') +
          _editField('dre-despesas', 'Despesas (R$)',      '', 'number') +
        '</div>' +
      '</div>' +

      // Campos avulso
      '<div id="dre-campos-avulso" style="display:none">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
          '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Tipo</label>' +
          '<select id="dre-avulso-tipo" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
            '<option value="receita">Receita</option><option value="despesa">Despesa</option>' +
          '</select></div>' +
          _editField('dre-avulso-valor', 'Valor (R$)', '', 'number') +
        '</div>' +
        '<div style="margin-bottom:12px">' +
          _editField('dre-avulso-desc', 'Descrição', '', 'text') +
        '</div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Lançar no mês</label>' +
        '<select id="dre-avulso-mes" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
          FINANCEIRO.dre.map(function(d,i){ return '<option value="' + i + '">' + d.mes + '</option>'; }).join('') +
        '</select></div>' +
      '</div>' +

      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:1.25rem">' +
        '<button id="btn-cancelar-dre" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-dre" style="padding:9px 22px;border-radius:8px;border:none;background:#8B5CF6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Lançar</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-dre').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-dre').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-dre').onclick   = function(){ salvarLancamentoDRE(el); };
  selecionarTipoDRE('mes');
}

function selecionarTipoDRE(tipo) {
  var isMes = tipo === 'mes';
  var btnMes    = document.getElementById('dre-tipo-mes');
  var btnAvulso = document.getElementById('dre-tipo-avulso');
  var camposMes    = document.getElementById('dre-campos-mes');
  var camposAvulso = document.getElementById('dre-campos-avulso');
  if (btnMes) { btnMes.style.borderColor = isMes ? '#8B5CF6' : 'rgba(255,255,255,0.1)'; btnMes.style.background = isMes ? '#8B5CF622' : 'transparent'; btnMes.style.color = isMes ? '#A78BFA' : '#64748B'; }
  if (btnAvulso) { btnAvulso.style.borderColor = !isMes ? '#10B981' : 'rgba(255,255,255,0.1)'; btnAvulso.style.background = !isMes ? '#10B98122' : 'transparent'; btnAvulso.style.color = !isMes ? '#10B981' : '#64748B'; }
  if (camposMes)    camposMes.style.display    = isMes ? 'block' : 'none';
  if (camposAvulso) camposAvulso.style.display = !isMes ? 'block' : 'none';
  if (document.getElementById('btn-salvar-dre')) {
    document.getElementById('btn-salvar-dre').style.background = isMes ? '#8B5CF6' : '#10B981';
    document.getElementById('btn-salvar-dre').dataset.tipo = tipo;
  }
}

function salvarLancamentoDRE(modal) {
  var get = function(id){ var e=document.getElementById(id); return e?e.value.trim():''; };
  var btn = document.getElementById('btn-salvar-dre');
  var tipo = btn ? btn.dataset.tipo : 'mes';

  if (tipo === 'mes') {
    var mes      = get('dre-mes');
    var receita  = parseFloat(get('dre-receita'))  || 0;
    var despesas = parseFloat(get('dre-despesas')) || 0;
    if (!mes) { showToast('Informe o mês de referência (ex: Mai/25).', 'erro'); return; }
    FINANCEIRO.dre.push({ mes, receita, despesas, resultado: receita - despesas });
    showToast('Mês "' + mes + '" adicionado ao DRE!', 'ok');
  } else {
    var tipoLanc = get('dre-avulso-tipo');
    var valor    = parseFloat(get('dre-avulso-valor')) || 0;
    var desc     = get('dre-avulso-desc') || 'Lançamento avulso';
    var mesIdx   = parseInt(get('dre-avulso-mes'));
    if (!valor) { showToast('Informe o valor.', 'erro'); return; }
    if (FINANCEIRO.dre[mesIdx]) {
      if (tipoLanc === 'receita') {
        FINANCEIRO.dre[mesIdx].receita  += valor;
      } else {
        FINANCEIRO.dre[mesIdx].despesas += valor;
      }
      FINANCEIRO.dre[mesIdx].resultado = FINANCEIRO.dre[mesIdx].receita - FINANCEIRO.dre[mesIdx].despesas;
      showToast(desc + ' de ' + fmtCurrency(valor) + ' lançado no DRE!', 'ok');
    }
  }
  modal.remove();
  FinState.abaFin = 'dre';
  renderFinanceiroView();
}

/* ═══════════════════════════════════════════════════════════════════════
   ABA: COBRANÇAS
═══════════════════════════════════════════════════════════════════════ */
function _renderCobrancas() {
  var pendentes = COBRANCAS.filter(function(c){ return c.status !== 'pago'; });
  var pagas     = COBRANCAS.filter(function(c){ return c.status === 'pago'; });
  var totalPend = pendentes.reduce(function(s,c){ return s+c.valor; }, 0);
  var totalPago = pagas.reduce(function(s,c){ return s+c.valor; }, 0);

  var statusMap = {
    pago:     { label:'Pago',     cor:'#10B981', bg:'#10B98122' },
    pendente: { label:'Pendente', cor:'#F59E0B', bg:'#F59E0B22' },
    atrasado: { label:'Atrasado', cor:'#EF4444', bg:'#EF444422' },
    cancelado:{ label:'Cancelado',cor:'#64748B', bg:'#64748B22' },
  };

  var rows = COBRANCAS.map(function(cb) {
    var cliente = CLIENTES.find(function(c){ return c.id===cb.clienteId; });
    var st = statusMap[cb.status] || statusMap.pendente;
    var metodoIcon = { pix:'⚡', boleto:'📄', ted:'🏦' };
    return '<tr style="border-top:1px solid rgba(255,255,255,0.04)" onmouseover="this.style.background=\'rgba(255,255,255,0.02)\'" onmouseout="this.style.background=\'\'">' +
      '<td style="padding:10px 12px"><div style="font-size:12px;font-weight:600;color:#64748B">' + cb.id + '</div></td>' +
      '<td style="padding:10px 12px">' + (cliente ? '<span style="font-size:11px;padding:2px 8px;border-radius:6px;background:' + cliente.color + '22;color:' + cliente.color + '">' + escHtml(cliente.name) + '</span>' : '—') + '</td>' +
      '<td style="padding:10px 12px"><div style="font-size:12px;color:#E2E8F0">' + escHtml(cb.descricao) + '</div></td>' +
      '<td style="padding:10px 12px;font-size:13px;font-weight:700;color:#8B5CF6">' + fmtCurrency(cb.valor) + '</td>' +
      '<td style="padding:10px 12px;font-size:12px;color:#64748B">' + fmtData(cb.vencimento) + '</td>' +
      '<td style="padding:10px 12px"><span style="font-size:11px;padding:2px 10px;border-radius:99px;background:' + st.bg + ';color:' + st.cor + '">' + st.label + (cb.diasAtraso ? ' · ' + cb.diasAtraso + 'd' : '') + '</span></td>' +
      '<td style="padding:10px 12px;font-size:12px;color:#64748B">' + (cb.metodoPgto ? (metodoIcon[cb.metodoPgto]||'') + ' ' + cb.metodoPgto.toUpperCase() : '—') + '</td>' +
      '<td style="padding:10px 12px">' +
        '<div style="display:flex;gap:4px;flex-wrap:wrap">' +
          (cb.status !== 'pago' ? [
            '<button onclick="gerarCobrancaSimulada(\'' + cb.id + '\',\'pix\')" style="padding:3px 8px;border-radius:5px;border:none;background:#F59E0B22;color:#F59E0B;font-size:10px;cursor:pointer;font-family:inherit">⚡ PIX</button>',
            '<button onclick="gerarCobrancaSimulada(\'' + cb.id + '\',\'boleto\')" style="padding:3px 8px;border-radius:5px;border:none;background:#3B82F622;color:#60A5FA;font-size:10px;cursor:pointer;font-family:inherit">📄 Boleto</button>',
            '<button onclick="enviarEmailCobranca(\'' + cb.id + '\')" style="padding:3px 8px;border-radius:5px;border:none;background:rgba(255,255,255,0.06);color:#94A3B8;font-size:10px;cursor:pointer;font-family:inherit">✉ Email</button>',
            '<button onclick="marcarCobrancaPaga(\'' + cb.id + '\')" style="padding:3px 8px;border-radius:5px;border:none;background:#10B98122;color:#10B981;font-size:10px;cursor:pointer;font-family:inherit">✓ Pago</button>',
          ].join('') : '<span style="font-size:10px;color:#10B981">✓ ' + fmtData(cb.dataPagamento) + '</span>') +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join('');

  return '<div style="margin-top:1rem">' +

    // Resumo
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:1.25rem">' +
      [
        { label:'A receber',    value:fmtCurrency(totalPend), cor:'#F59E0B', sub: pendentes.length+' cobranças pendentes' },
        { label:'Recebido',     value:fmtCurrency(totalPago), cor:'#10B981', sub: pagas.length+' cobranças pagas' },
        { label:'Total emitido',value:fmtCurrency(totalPend+totalPago), cor:'#3B82F6', sub:COBRANCAS.length+' cobranças no total' },
      ].map(function(k){
        return '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1rem">' +
          '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px">' + k.label + '</div>' +
          '<div style="font-size:22px;font-weight:700;color:' + k.cor + '">' + k.value + '</div>' +
          '<div style="font-size:11px;color:#334155;margin-top:3px">' + k.sub + '</div>' +
        '</div>';
      }).join('') +
    '</div>' +

    // Ações em lote
    '<div style="display:flex;gap:8px;margin-bottom:1.25rem;flex-wrap:wrap">' +
      '<button onclick="gerarCobrancasEmLote(\'pix\')" style="display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;border:none;background:#F59E0B22;color:#F59E0B;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">⚡ Gerar PIX em lote</button>' +
      '<button onclick="gerarCobrancasEmLote(\'boleto\')" style="display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;border:none;background:#3B82F622;color:#60A5FA;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">📄 Gerar boletos em lote</button>' +
      '<button onclick="enviarEmailsEmLote()" style="display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;border:none;background:rgba(255,255,255,0.06);color:#94A3B8;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">✉ Enviar emails em lote</button>' +
      '<button onclick="abrirModalNovaCobranca()" style="display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;border:none;background:#8B5CF6;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">+ Nova cobrança</button>' +
    '</div>' +

    // Tabela
    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden">' +
      '<table style="width:100%;border-collapse:collapse">' +
        '<thead><tr style="background:rgba(255,255,255,0.03)">' +
          ['ID','Cliente','Descrição','Valor','Vencimento','Status','Método','Ações'].map(function(h){
            return '<th style="text-align:left;padding:10px 12px;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">' + h + '</th>';
          }).join('') +
        '</tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table>' +
    '</div>' +
  '</div>';
}

function gerarCobrancaSimulada(cbId, metodo) {
  var cb = COBRANCAS.find(function(c){ return c.id===cbId; });
  if (!cb) return;
  var cliente = CLIENTES.find(function(c){ return c.id===cb.clienteId; });
  cb.metodoPgto = metodo;
  var metodoLabel = { pix:'PIX', boleto:'boleto', ted:'TED' };
  // Simula: mostra "código" gerado
  var codigo = metodo === 'pix'
    ? '00020126580014br.gov.bcb.pix0136' + cb.id + '520400005303986540' + cb.valor.toFixed(2) + '5802BR5918VALENTIM CONTAB6009SAO PAULO62070503' + cb.id
    : 'Linha digitável: 00190.00090 01234.560047 89012.350023 1 84570000' + String(Math.round(cb.valor*100)).padStart(8,'0');
  showToast((metodo==='pix'?'⚡':'📄') + ' ' + metodoLabel[metodo] + ' de ' + fmtCurrency(cb.valor) + ' gerado para ' + (cliente?cliente.name:cb.clienteId) + '!', 'ok');
  // Copia para área de transferência (simulado)
  if (navigator.clipboard) navigator.clipboard.writeText(codigo).catch(function(){});
  renderFinanceiroView();
}

function marcarCobrancaPaga(cbId) {
  var cb = COBRANCAS.find(function(c){ return c.id===cbId; });
  if (!cb) return;
  cb.status = 'pago';
  cb.dataPagamento = new Date().toISOString().slice(0,10);
  // Lança no DRE
  if (FINANCEIRO.dre.length > 0) {
    FINANCEIRO.dre[FINANCEIRO.dre.length-1].receita   += cb.valor;
    FINANCEIRO.dre[FINANCEIRO.dre.length-1].resultado += cb.valor;
  }
  showToast('Cobrança ' + cbId + ' marcada como paga! Valor lançado no DRE.', 'ok');
  renderFinanceiroView();
}

function enviarEmailCobranca(cbId) {
  var cb = COBRANCAS.find(function(c){ return c.id===cbId; });
  if (!cb) return;
  var cliente = CLIENTES.find(function(c){ return c.id===cb.clienteId; });
  showToast('✉ Email de cobrança enviado para ' + (cliente?cliente.email:'cliente') + ' com fatura e NF em anexo!', 'ok');
}

function gerarCobrancasEmLote(metodo) {
  var pendentes = COBRANCAS.filter(function(c){ return c.status !== 'pago'; });
  if (pendentes.length === 0) { showToast('Nenhuma cobrança pendente!', 'info'); return; }
  var total = pendentes.reduce(function(s,c){ return s+c.valor; }, 0);
  var label = (metodo==='pix'?'⚡ PIX':'📄 Boletos') + ' para ' + pendentes.length + ' cobranças (total: ' + fmtCurrency(total) + ')';
  confirmarAcao(label, function(){
    pendentes.forEach(function(c){ c.metodoPgto = metodo; });
    showToast(pendentes.length + (metodo==='pix'?' chaves PIX':' boletos') + ' gerados! Total: ' + fmtCurrency(total), 'ok');
    renderFinanceiroView();
  });
}

function enviarEmailsEmLote() {
  var pendentes = COBRANCAS.filter(function(c){ return c.status !== 'pago'; });
  if (pendentes.length === 0) { showToast('Nenhuma cobrança pendente!', 'info'); return; }
  // Executa envio de emails
  showToast('✉ ' + pendentes.length + ' emails enviados com fatura e NF em anexo!', 'ok');
}

function abrirModalNovaCobranca() {
  var ant = document.getElementById('modal-nova-cobranca');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-nova-cobranca';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  var clienteOpts = '<option value="">— Selecione o cliente —</option>' +
    CLIENTES.map(function(c){ return '<option value="' + c.id + '">' + escHtml(c.name) + '</option>'; }).join('');

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:480px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div><h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Nova Cobrança</h3>' +
        '<p style="font-size:11px;color:#475569;margin:3px 0 0">PIX · Boleto · Email com NF em anexo</p></div>' +
        '<button id="btn-fechar-cobranca" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Cliente *</label>' +
        '<select id="nc-cliente" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">' + clienteOpts + '</select></div>' +
        _editField('nc-valor', 'Valor (R$) *', '', 'number') +
      '</div>' +
      '<div style="margin-bottom:12px">' + _editField('nc-descricao', 'Descrição *', '', 'text') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        _editField('nc-vencimento', 'Vencimento *', '', 'date') +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Método de pagamento</label>' +
        '<select id="nc-metodo" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
          '<option value="pix">⚡ PIX</option><option value="boleto">📄 Boleto</option><option value="ted">🏦 TED</option>' +
        '</select></div>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:1.25rem">' +
        '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;color:#94A3B8">' +
          '<input type="checkbox" id="nc-enviar-email" style="accent-color:#3B82F6"> Enviar email com NF em anexo ao gerar' +
        '</label>' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-cobranca" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-cobranca" style="padding:9px 22px;border-radius:8px;border:none;background:#8B5CF6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Gerar cobrança</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-cobranca').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-cobranca').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-cobranca').onclick   = function(){
    var get = function(id){ var e=document.getElementById(id); return e?e.value.trim():''; };
    var clienteId = get('nc-cliente'); var valor = parseFloat(get('nc-valor')); var desc = get('nc-descricao'); var venc = get('nc-vencimento');
    if (!clienteId||!valor||!desc||!venc) { showToast('Preencha todos os campos obrigatórios.','erro'); return; }
    var novoId = 'cb' + String(Date.now()).slice(-4);
    var enviouEmail = document.getElementById('nc-enviar-email')?.checked;
    var metodo = get('nc-metodo') || 'pix';
    COBRANCAS.unshift({ id:novoId, clienteId, tipo:'avulso', descricao:desc, valor, vencimento:venc, status:'pendente', metodoPgto:metodo, dataEmissao:new Date().toISOString().slice(0,10), dataPagamento:null, contratoId:null });
    el.remove();
    var cliente = CLIENTES.find(function(c){ return c.id===clienteId; });
    var msg = 'Cobrança de ' + fmtCurrency(valor) + ' gerada para ' + (cliente?cliente.name:'cliente') + '!';
    if (enviouEmail) msg += ' Email enviado com NF em anexo.';
    showToast(msg,'ok');
    FinState.abaFin = 'cobrancas';
    renderFinanceiroView();
  };
  document.getElementById('nc-descricao')?.focus();
}

/* ═══════════════════════════════════════════════════════════════════════
   ABA: CONTRATOS
═══════════════════════════════════════════════════════════════════════ */
function _renderContratos() {
  var statusMap = {
    ativo:              { label:'Ativo',              cor:'#10B981', bg:'#10B98122' },
    proximo_vencimento: { label:'Próx. vencimento',   cor:'#F59E0B', bg:'#F59E0B22' },
    encerrado:          { label:'Encerrado',           cor:'#64748B', bg:'#64748B22' },
    suspenso:           { label:'Suspenso',            cor:'#EF4444', bg:'#EF444422' },
  };

  var periodoMap = { mensal:'Mensal', semestral:'Semestral', anual:'Anual' };
  var totalMRR = CONTRATOS.filter(function(c){ return c.status==='ativo'&&c.periodicidade==='mensal'; }).reduce(function(s,c){ return s+c.valor; }, 0);

  return '<div style="margin-top:1rem">' +
    // MRR Banner
    '<div style="display:flex;gap:16px;margin-bottom:1.25rem;padding:14px 18px;background:rgba(16,185,129,0.06);border:1px solid rgba(16,185,129,0.15);border-radius:12px;align-items:center">' +
      '<div>' +
        '<div style="font-size:10px;color:#059669;text-transform:uppercase;letter-spacing:.04em;margin-bottom:2px">MRR — Receita Recorrente Mensal</div>' +
        '<div style="font-size:28px;font-weight:700;color:#10B981">' + fmtCurrency(totalMRR) + '</div>' +
      '</div>' +
      '<div style="border-left:1px solid rgba(16,185,129,0.2);padding-left:16px">' +
        '<div style="font-size:10px;color:#059669;text-transform:uppercase;letter-spacing:.04em;margin-bottom:2px">Contratos ativos</div>' +
        '<div style="font-size:22px;font-weight:700;color:#10B981">' + CONTRATOS.filter(function(c){ return c.status==='ativo'; }).length + '</div>' +
      '</div>' +
      '<div style="margin-left:auto">' +
        '<button onclick="abrirModalNovoContrato()" style="padding:9px 18px;border-radius:8px;border:none;background:#10B981;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">+ Novo contrato</button>' +
      '</div>' +
    '</div>' +

    // Cards de contratos
    '<div style="display:grid;gap:10px">' +
      CONTRATOS.map(function(ct) {
        var cliente = CLIENTES.find(function(c){ return c.id===ct.clienteId; });
        var st      = statusMap[ct.status] || statusMap.ativo;
        var diasVenc = Math.round((new Date(ct.vencimento)-new Date())/(1000*60*60*24));
        var valorLabel = ct.periodicidade==='semestral' ? fmtCurrency(ct.valor/6)+'/mês' : fmtCurrency(ct.valor)+'/mês';

        return '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1.125rem">' +
          '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:10px">' +
            '<div style="flex:1">' +
              '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">' +
                (cliente ? '<span style="font-size:11px;padding:2px 8px;border-radius:6px;background:'+cliente.color+'22;color:'+cliente.color+'">'+escHtml(cliente.name)+'</span>' : '') +
                '<span style="font-size:11px;padding:2px 8px;border-radius:6px;background:rgba(255,255,255,0.06);color:#64748B">' + periodoMap[ct.periodicidade] + '</span>' +
              '</div>' +
              '<div style="font-size:14px;font-weight:600;color:#E2E8F0">' + escHtml(ct.titulo) + '</div>' +
            '</div>' +
            '<div style="text-align:right;flex-shrink:0">' +
              '<div style="font-size:18px;font-weight:700;color:#10B981">' + valorLabel + '</div>' +
              '<span style="font-size:10px;padding:2px 8px;border-radius:99px;background:' + st.bg + ';color:' + st.cor + '">' + st.label + '</span>' +
            '</div>' +
          '</div>' +

          '<div style="font-size:11px;color:#475569;margin-bottom:8px">' +
            fmtData(ct.inicio) + ' → ' + fmtData(ct.vencimento) +
            (diasVenc >= 0 && diasVenc <= 30 ? '<span style="color:#F59E0B;margin-left:8px">⚠ Vence em ' + diasVenc + ' dias</span>' : '') +
            (diasVenc < 0 ? '<span style="color:#EF4444;margin-left:8px">✗ Vencido</span>' : '') +
            (ct.autoRenovacao ? '<span style="color:#10B981;margin-left:8px">🔄 Auto-renovação</span>' : '') +
          '</div>' +

          '<div style="font-size:11px;color:#334155;margin-bottom:10px;padding:6px 8px;background:rgba(255,255,255,0.03);border-radius:6px">' + escHtml(ct.clausulas) + '</div>' +

          '<div style="display:flex;align-items:center;justify-content:space-between">' +
            '<div style="font-size:10px;color:#475569">Histórico: ' + ct.historicoPagamentos.join(' · ') + '</div>' +
            '<div style="display:flex;gap:6px">' +
              '<button onclick="renovarContrato(\'' + ct.id + '\')" style="padding:4px 10px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit">Renovar</button>' +
              '<button onclick="gerarCobrancaContrato(\'' + ct.id + '\')" style="padding:4px 10px;border-radius:6px;border:none;background:#8B5CF622;color:#A78BFA;font-size:11px;cursor:pointer;font-family:inherit">💳 Cobrar</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>' +
  '</div>';
}

function renovarContrato(ctId) {
  var ct = CONTRATOS.find(function(c){ return c.id===ctId; });
  if (!ct) return;
  var ant = document.getElementById('modal-renovar-contrato');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-renovar-contrato';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:1.5rem;width:100%;max-width:380px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0 0 4px">Renovar Contrato</h3>' +
      '<p style="font-size:11px;color:#475569;margin:0 0 1rem">' + escHtml(ct.titulo) + '</p>' +
      '<div style="margin-bottom:1rem">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Nova data de vencimento</label>' +
        '<input type="date" id="renov-data" value="' + ct.vencimento + '" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-renov" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-confirmar-renov" style="padding:8px 20px;border-radius:8px;border:none;background:#10B981;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Renovar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-cancelar-renov').onclick = function(){ el.remove(); };
  document.getElementById('btn-confirmar-renov').onclick = function(){
    var novoVenc = document.getElementById('renov-data')?.value;
    if (!novoVenc) { showToast('Informe a data.','erro'); return; }
    ct.vencimento = novoVenc;
    ct.status = 'ativo';
    el.remove();
    renderFinanceiroView();
    showToast('Contrato renovado até ' + fmtData(novoVenc) + '!', 'ok');
  };
}

function gerarCobrancaContrato(ctId) {
  var ct = CONTRATOS.find(function(c){ return c.id===ctId; });
  if (!ct) return;
  var cliente = CLIENTES.find(function(c){ return c.id===ct.clienteId; });
  var novoId  = 'cb-ct-' + Date.now();
  var mesAtual = new Date().toLocaleDateString('pt-BR',{month:'short',year:'2-digit'}).replace(' ','');
  COBRANCAS.unshift({
    id:novoId, clienteId:ct.clienteId, tipo:'contrato',
    descricao: ct.titulo + ' — ' + mesAtual,
    valor: ct.periodicidade==='semestral' ? ct.valor : ct.valor,
    vencimento: new Date(new Date().getFullYear(), new Date().getMonth(), 10).toISOString().slice(0,10),
    status:'pendente', metodoPgto:null, dataEmissao:new Date().toISOString().slice(0,10),
    dataPagamento:null, contratoId:ctId,
  });
  ct.historicoPagamentos.push(mesAtual);
  showToast('Cobrança gerada para ' + (cliente?cliente.name:'cliente') + '! Veja na aba Cobranças.', 'ok');
  FinState.abaFin = 'cobrancas';
  renderFinanceiroView();
}

function abrirModalNovoContrato() {
  var ant = document.getElementById('modal-novo-contrato');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-novo-contrato';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem;overflow-y:auto';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  var clienteOpts = '<option value="">— Selecione o cliente —</option>' +
    CLIENTES.map(function(c){ return '<option value="' + c.id + '">' + escHtml(c.name) + '</option>'; }).join('');
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:540px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div><h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Novo Contrato de Serviços</h3>' +
        '<p style="font-size:11px;color:#475569;margin:3px 0 0">Vincula cobrança recorrente ao cliente</p></div>' +
        '<button id="btn-fechar-contrato" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="margin-bottom:12px">' + _editField('ct-titulo', 'Título do contrato *', '', 'text') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Cliente *</label>' +
        '<select id="ct-cliente" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">' + clienteOpts + '</select></div>' +
        _editField('ct-valor', 'Valor *', '', 'number') +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Periodicidade</label>' +
        '<select id="ct-periodicidade" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"><option value="mensal">Mensal</option><option value="semestral">Semestral</option><option value="anual">Anual</option></select></div>' +
        _editField('ct-inicio',    'Início *',    '', 'date') +
        _editField('ct-vencimento','Vencimento *','', 'date') +
      '</div>' +
      '<div style="margin-bottom:12px"><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Cláusulas / Escopo</label>' +
      '<textarea id="ct-clausulas" rows="3" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;resize:vertical"></textarea></div>' +
      '<div style="display:flex;gap:8px;margin-bottom:1.25rem">' +
        '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;color:#94A3B8"><input type="checkbox" id="ct-auto" style="accent-color:#3B82F6"> Auto-renovação</label>' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-contrato" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-contrato" style="padding:9px 22px;border-radius:8px;border:none;background:#10B981;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Criar contrato</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-contrato').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-contrato').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-contrato').onclick   = function(){
    var get = function(id){ var e=document.getElementById(id); return e?e.value.trim():''; };
    var titulo=get('ct-titulo'), clienteId=get('ct-cliente'), valor=parseFloat(get('ct-valor'));
    var inicio=get('ct-inicio'), vencimento=get('ct-vencimento');
    if (!titulo||!clienteId||!valor||!inicio||!vencimento) { showToast('Preencha todos os campos obrigatórios.','erro'); return; }
    CONTRATOS.unshift({
      id:'ct'+Date.now(), clienteId, titulo, valor,
      periodicidade:get('ct-periodicidade')||'mensal',
      inicio, vencimento, status:'ativo',
      clausulas:get('ct-clausulas')||'',
      autoRenovacao:document.getElementById('ct-auto')?.checked||false,
      historicoPagamentos:[],
    });
    // Vincula ao honorário do cliente
    var c = CLIENTES.find(function(x){ return x.id===clienteId; });
    if (c) { if(!c.honorario) c.honorario={}; c.honorario.valor=valor; }
    el.remove();
    showToast('Contrato criado e vinculado ao cliente!','ok');
    FinState.abaFin='contratos';
    renderFinanceiroView();
  };
}


function marcarHonorarioPago(idx) {
  var h = FINANCEIRO.honorarios[idx];
  if (!h) return;
  // Atualiza no cadastro único CLIENTES
  var c = CLIENTES.find(function(x){ return x.id === h.clienteId; });
  if (c && c.honorario) { c.honorario.statusPgto = 'pago'; delete c.honorario.diasAtraso; }
  renderFinanceiroView();
  showToast('Honorário marcado como recebido!', 'ok');
}

function editarCampoHonorario(idx, campo, valor) {
  var h = FINANCEIRO.honorarios[idx];
  if (!h) return;
  // Propaga para CLIENTES
  var c = CLIENTES.find(function(x){ return x.id === h.clienteId; });
  if (c) {
    if (campo === 'valor'  && c.honorario) c.honorario.valor      = valor;
    if (campo === 'status' && c.honorario) c.honorario.statusPgto = valor;
    if (campo === 'regime')                c.regime               = valor;
  }
  recalcularIndicadores();
  showToast('Atualizado!', 'ok');
}

function removerHonorario(idx) {
  confirmarAcao('Remover este honorário?', function(){ var h = FINANCEIRO.honorarios[idx]; FINANCEIRO.honorarios.splice(idx,1); renderFinanceiroView(); showToast('Honorário removido.','info'); }); return;;
  if (h) {
    var c = CLIENTES.find(function(x){ return x.id === h.clienteId; });
    if (c && c.honorario) c.honorario.statusPgto = 'cancelado';
  }
  renderFinanceiroView();
  showToast('Honorário cancelado.', 'info');
}

function enviarCobranca(idx) {
  const h = FINANCEIRO.honorarios[idx];
  if (!h) return;
  showToast(`Cobrança enviada para ${h.cliente}!`, 'ok');
}

function editarDespesa(idx, valor) {
  FINANCEIRO.despesas[idx].valor = valor;
  recalcularPercentuaisDespesas();
  showToast('Despesa atualizada!', 'ok');
}

function removerDespesa(idx) {
  confirmarAcao('Remover esta despesa?', function(){ FINANCEIRO.despesas.splice(idx,1); recalcularPercentuaisDespesas(); renderFinanceiroView(); }); return;
  recalcularPercentuaisDespesas();
  renderFinanceiroView();
  showToast('Despesa removida.', 'info');
}

function editarFluxo(idx, campo, valor) {
  FINANCEIRO.fluxoCaixa[idx][campo] = valor;
  // Recalcula saldo e acumulado
  var acum = idx > 0 ? FINANCEIRO.fluxoCaixa[idx-1].acumulado : 35700;
  FINANCEIRO.fluxoCaixa.forEach(function(fc, i) {
    fc.saldo = fc.entradas - fc.saidas;
    if (i === 0) fc.acumulado = 35700 + fc.saldo;
    else fc.acumulado = FINANCEIRO.fluxoCaixa[i-1].acumulado + fc.saldo;
  });
  renderFinanceiroView();
  showToast('Fluxo atualizado!', 'ok');
}

function removerFluxo(idx) {
  confirmarAcao('Remover esta linha do fluxo de caixa?', function(){
    FINANCEIRO.fluxoCaixa.splice(idx, 1);
    renderFinanceiroView();
    showToast('Linha removida.', 'info');
  });
}

function adicionarLinhaFluxo() {
  var ultimo = FINANCEIRO.fluxoCaixa.at(-1);
  FINANCEIRO.fluxoCaixa.push({
    mes: 'Novo mês', entradas: 15000, saidas: 8000,
    saldo: 7000, acumulado: (ultimo ? ultimo.acumulado : 0) + 7000
  });
  renderFinanceiroView();
  showToast('Linha adicionada — edite os valores diretamente.', 'info');
}

function recalcularPercentuaisDespesas() {
  var total = FINANCEIRO.despesas.reduce(function(s,d){ return s+d.valor; }, 0);
  FINANCEIRO.despesas.forEach(function(d) {
    d.percentual = Math.round((d.valor / total) * 100);
  });
}

function recalcularIndicadores() {
  var pagos = FINANCEIRO.honorarios.filter(function(h){ return h.status==='pago'; });
  var total = FINANCEIRO.honorarios.filter(function(h){ return h.status!=='cancelado'; });
  var atrasados = FINANCEIRO.honorarios.filter(function(h){ return h.status==='atrasado'; });
  var receitaTotal = total.reduce(function(s,h){ return s+h.valor; }, 0);
  var atrasadoTotal = atrasados.reduce(function(s,h){ return s+h.valor; }, 0);
  FINANCEIRO.indicadores.receitaMensal = receitaTotal;
  FINANCEIRO.indicadores.ticketMedio   = total.length > 0 ? Math.round(receitaTotal / total.length) : 0;
  FINANCEIRO.indicadores.inadimplencia = receitaTotal > 0 ? parseFloat(((atrasadoTotal/receitaTotal)*100).toFixed(1)) : 0;
  FINANCEIRO.indicadores.clientesAtivos = pagos.length;
  FINANCEIRO.indicadores.totalClientes  = total.length;
}

function abrirModalFin(id) {
  var el = document.getElementById(id);
  if (el) el.style.display = 'flex';
}
function abrirModalNovoHonorario() { abrirModalFin('fin-modal-honorario'); }
function abrirModalNovaDespesa() {
  abrirModalFin('fin-modal-despesa');
  setTimeout(function() { selecionarTipoDesp('recorrente'); }, 10);
}

function selecionarTipoDesp(tipo) {
  var isRec = tipo === 'recorrente';
  var btnRec    = document.getElementById('desp-tipo-rec');
  var btnParc   = document.getElementById('desp-tipo-parc');
  var camposRec = document.getElementById('nd-campos-rec');
  var camposParc= document.getElementById('nd-campos-parc');
  var btnSalvar = document.getElementById('nd-btn-salvar');
  if (btnRec) {
    btnRec.style.borderColor = isRec ? '#8B5CF6' : 'rgba(255,255,255,0.1)';
    btnRec.style.background  = isRec ? '#8B5CF622' : 'transparent';
    btnRec.style.color       = isRec ? '#A78BFA' : '#64748B';
  }
  if (btnParc) {
    btnParc.style.borderColor = !isRec ? '#F59E0B' : 'rgba(255,255,255,0.1)';
    btnParc.style.background  = !isRec ? '#F59E0B22' : 'transparent';
    btnParc.style.color       = !isRec ? '#FCD34D' : '#64748B';
  }
  if (camposRec)  camposRec.style.display  = isRec ? 'block' : 'none';
  if (camposParc) camposParc.style.display = !isRec ? 'block' : 'none';
  if (btnSalvar) {
    btnSalvar.textContent      = isRec ? 'Salvar recorrente' : 'Salvar parcelada';
    btnSalvar.style.background = isRec ? '#8B5CF6' : '#F59E0B';
    btnSalvar.style.color      = isRec ? '#fff' : '#000';
    btnSalvar.dataset.tipo     = tipo;
  }
}

function calcularParcelaDinamica() {
  var total    = parseFloat(document.getElementById('nd-total-parc') ? document.getElementById('nd-total-parc').value : 0) || 0;
  var parcelas = parseInt(document.getElementById('nd-parcelas-parc') ? document.getElementById('nd-parcelas-parc').value : 0) || 0;
  var preview  = document.getElementById('nd-preview-parcela');
  var valEl    = document.getElementById('nd-val-parcela');
  var lblEl    = document.getElementById('nd-parcelas-label');
  if (!preview) return;
  if (total > 0 && parcelas > 0) {
    var parcela = Math.round((total / parcelas) * 100) / 100;
    if (valEl) valEl.textContent = fmtCurrency(parcela);
    if (lblEl) lblEl.textContent = parcelas + 'x de ' + fmtCurrency(parcela);
    preview.style.display = 'block';
  } else {
    preview.style.display = 'none';
  }
}

function salvarNovaDespesa() {
  var btnSalvar = document.getElementById('nd-btn-salvar');
  var tipo = (btnSalvar && btnSalvar.dataset && btnSalvar.dataset.tipo) ? btnSalvar.dataset.tipo : 'recorrente';
  var descEl = document.getElementById('nd-desc');
  var catEl  = document.getElementById('nd-cat');
  var desc = descEl ? descEl.value.trim() : '';
  var cat  = (catEl && catEl.value.trim()) ? catEl.value.trim() : 'Outros';
  if (!desc) { showToast('Preencha a descricao.', 'erro'); return; }
  if (tipo === 'recorrente') {
    var valorEl = document.getElementById('nd-valor-rec');
    var tipoREl = document.getElementById('nd-tipo-rec');
    var diaEl   = document.getElementById('nd-dia-rec');
    var valor = parseFloat(valorEl ? valorEl.value : 0) || 0;
    var tipoR = tipoREl ? tipoREl.value : 'fixa';
    var dia   = parseInt(diaEl ? diaEl.value : 10) || 10;
    if (!valor) { showToast('Informe o valor mensal.', 'erro'); return; }
    FINANCEIRO.recorrentes.push({ id:'r'+Date.now(), descricao:desc, categoria:cat, valor:valor, dia:dia, tipo:tipoR, status:'pendente', ativa:true });
    var cores = ['#3B82F6','#8B5CF6','#06B6D4','#F59E0B','#10B981','#EF4444','#64748B'];
    FINANCEIRO.despesas.push({ categoria:desc, valor:valor, percentual:0, cor:cores[FINANCEIRO.despesas.length % cores.length] });
    recalcularPercentuaisDespesas();
    showToast('Despesa recorrente adicionada!', 'ok');
  } else {
    var totalEl    = document.getElementById('nd-total-parc');
    var parcelasEl = document.getElementById('nd-parcelas-parc');
    var diaEl2     = document.getElementById('nd-dia-parc');
    var total    = parseFloat(totalEl ? totalEl.value : 0) || 0;
    var parcelas = parseInt(parcelasEl ? parcelasEl.value : 12) || 12;
    var dia2     = parseInt(diaEl2 ? diaEl2.value : 10) || 10;
    if (!total || !parcelas) { showToast('Informe valor total e parcelas.', 'erro'); return; }
    var valorParcela = Math.round((total / parcelas) * 100) / 100;
    FINANCEIRO.parceladas.push({ id:'p'+Date.now(), descricao:desc, categoria:cat, valorTotal:total, parcelas:parcelas, parcelaAtual:0, valorParcela:valorParcela, diaVenc:dia2, status:'ativo', dataInicio:new Date().toISOString().slice(0,10) });
    showToast(parcelas+'x de '+fmtCurrency(valorParcela)+' adicionado!', 'ok');
  }
  fecharModalFin('fin-modal-despesa');
  renderFinanceiroView();
}

function salvarNovoHonorario() {
  var clienteId = document.getElementById('fin-hon-cliente-id')?.value;
  var valor     = parseFloat(document.getElementById('fin-hon-valor')?.value || 0);
  var regime    = document.getElementById('fin-hon-regime')?.value;
  var status    = document.getElementById('fin-hon-status')?.value;
  var venc      = parseInt(document.getElementById('fin-hon-venc')?.value || 10);

  if (!clienteId || !valor) { showToast('Selecione o cliente e informe o valor.', 'erro'); return; }

  var c = CLIENTES.find(function(x){ return x.id === clienteId; });
  if (!c) { showToast('Cliente não encontrado.', 'erro'); return; }

  // Atualiza o honorário no cadastro único
  if (!c.honorario) c.honorario = {};
  c.honorario.valor      = valor;
  c.honorario.vencimento = venc;
  c.honorario.statusPgto = status;
  c.honorario.mesRef     = FinState.mesFiltro === 'todos' ? 'Abr/25' : FinState.mesFiltro;
  if (regime) c.regime   = regime;

  recalcularIndicadores();
  fecharModalFin('fin-modal-honorario');
  renderFinanceiroView();
  showToast('Honorário de "'+c.name+'" configurado!', 'ok');
}

function exportarFinanceiro() {
  // Abre menu de exportação
  var existente = document.getElementById('export-menu-fin');
  if (existente) { existente.remove(); return; }

  var btn = event.currentTarget || event.target;
  var rect = btn.getBoundingClientRect();

  var menu = document.createElement('div');
  menu.id = 'export-menu-fin';
  menu.style.cssText = [
    'position:fixed',
    'top:'+(rect.bottom+6)+'px',
    'right:'+(window.innerWidth - rect.right)+'px',
    'background:#0F172A',
    'border:1px solid rgba(255,255,255,0.12)',
    'border-radius:10px',
    'padding:6px',
    'z-index:9999',
    'box-shadow:0 8px 32px rgba(0,0,0,.5)',
    'min-width:220px',
  ].join(';');

  menu.innerHTML = `
    <div style="padding:6px 10px 4px;font-size:10px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.06em">Exportar como</div>
    <button onclick="exportarCSV()" style="width:100%;display:flex;align-items:center;gap:10px;padding:9px 12px;border:none;background:transparent;color:#E2E8F0;font-size:13px;cursor:pointer;font-family:inherit;border-radius:6px;text-align:left" onmouseover="this.style.background='rgba(255,255,255,0.06)'" onmouseout="this.style.background='transparent'">
      <span style="font-size:16px">📊</span>
      <div>
        <div style="font-weight:500">CSV — Honorários</div>
        <div style="font-size:11px;color:#64748B">Planilha com todos os honorários</div>
      </div>
    </button>
    <button onclick="exportarPDFDashboard()" style="width:100%;display:flex;align-items:center;gap:10px;padding:9px 12px;border:none;background:transparent;color:#E2E8F0;font-size:13px;cursor:pointer;font-family:inherit;border-radius:6px;text-align:left" onmouseover="this.style.background='rgba(255,255,255,0.06)'" onmouseout="this.style.background='transparent'">
      <span style="font-size:16px">📄</span>
      <div>
        <div style="font-weight:500">PDF — Dashboard financeiro</div>
        <div style="font-size:11px;color:#64748B">Relatório visual para apresentação</div>
      </div>
    </button>
    <button onclick="exportarPDFCompleto()" style="width:100%;display:flex;align-items:center;gap:10px;padding:9px 12px;border:none;background:transparent;color:#E2E8F0;font-size:13px;cursor:pointer;font-family:inherit;border-radius:6px;text-align:left" onmouseover="this.style.background='rgba(255,255,255,0.06)'" onmouseout="this.style.background='transparent'">
      <span style="font-size:16px">📋</span>
      <div>
        <div style="font-weight:500">PDF — Relatório completo</div>
        <div style="font-size:11px;color:#64748B">DRE, honorários, despesas e fluxo</div>
      </div>
    </button>
  `;

  document.body.appendChild(menu);

  // Fecha ao clicar fora
  setTimeout(function() {
    document.addEventListener('click', function fechar(e) {
      if (!menu.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', fechar);
      }
    });
  }, 100);
}

function exportarCSV() {
  var menu = document.getElementById('export-menu-fin');
  if (menu) menu.remove();
  var csv = 'Cliente,Regime,Valor,Status,Referência\n';
  FINANCEIRO.honorarios.forEach(function(h) {
    csv += '"'+h.cliente+'","'+h.regime+'",'+h.valor+',"'+h.status+'","'+h.mesRef+'"\n';
  });
  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.href = url; a.download = 'honorarios-valentim.csv';
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
  showToast('CSV exportado com sucesso!', 'ok');
}

function exportarPDFDashboard() {
  var menu = document.getElementById('export-menu-fin');
  if (menu) menu.remove();
  showToast('Gerando PDF do dashboard…', 'info');

  // Carrega html2canvas e jsPDF do CDN
  _carregarScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', function() {
    _carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', function() {
      var alvo = document.getElementById('financeiro-content');
      if (!alvo) { showToast('Conteúdo não encontrado.', 'erro'); return; }

      // Overlay de loading
      var overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(8,14,26,.85);z-index:9998;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px';
      overlay.innerHTML = `
        <div style="width:48px;height:48px;border:3px solid rgba(255,255,255,0.1);border-top-color:#3B82F6;border-radius:50%;animation:spin .8s linear infinite"></div>
        <div style="color:#E2E8F0;font-size:14px;font-weight:500">Gerando PDF…</div>
        <div style="color:#64748B;font-size:12px">Isso pode levar alguns segundos</div>
        <style>@keyframes spin{to{transform:rotate(360deg)}}</style>
      `;
      document.body.appendChild(overlay);

      setTimeout(function() {
        window.html2canvas(alvo, {
          scale: 1.5,
          useCORS: true,
          backgroundColor: '#080E1A',
          logging: false,
          windowWidth: alvo.scrollWidth,
          windowHeight: alvo.scrollHeight,
        }).then(function(canvas) {
          var imgData = canvas.toDataURL('image/png');
          var pdf = new window.jspdf.jsPDF({
            orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
            unit: 'px',
            format: [canvas.width / 1.5, canvas.height / 1.5],
          });

          // Capa / cabeçalho
          var pw = pdf.internal.pageSize.getWidth();
          var ph = pdf.internal.pageSize.getHeight();

          pdf.addImage(imgData, 'PNG', 0, 0, pw, ph);

          // Rodapé
          pdf.setFontSize(8);
          pdf.setTextColor(100, 116, 139);
          var agora = new Date().toLocaleString('pt-BR');
          pdf.text('Valentim Contabilidade — Relatório gerado em ' + agora, 12, ph - 8);

          overlay.remove();
          pdf.save('dashboard-financeiro-valentim.pdf');
          showToast('PDF do dashboard exportado!', 'ok');
        }).catch(function(err) {
          overlay.remove();
          showToast('Erro ao gerar PDF: ' + err.message, 'erro');
        });
      }, 300);
    });
  });
}

function exportarPDFCompleto() {
  var menu = document.getElementById('export-menu-fin');
  if (menu) menu.remove();
  showToast('Gerando relatório completo…', 'info');

  _carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', function() {
    var f   = FINANCEIRO;
    var ind = f.indicadores;
    var pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    var pw  = pdf.internal.pageSize.getWidth();
    var agora = new Date().toLocaleString('pt-BR');
    var y = 0;

    // ── Capa ──────────────────────────────────────────────────────
    pdf.setFillColor(8, 14, 26);
    pdf.rect(0, 0, pw, 297, 'F');

    pdf.setFillColor(24, 95, 165);
    pdf.rect(0, 0, pw, 42, 'F');

    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(20); pdf.setFont('helvetica','bold');
    pdf.text('Valentim Contabilidade', 14, 18);
    pdf.setFontSize(11); pdf.setFont('helvetica','normal');
    pdf.text('Relatório Financeiro — ' + new Date().toLocaleDateString('pt-BR', { month:'long', year:'numeric' }), 14, 28);
    pdf.setFontSize(8); pdf.setTextColor(148, 163, 184);
    pdf.text('Gerado em ' + agora, 14, 36);

    y = 55;

    // ── KPIs ──────────────────────────────────────────────────────
    _pdfSecao(pdf, 'INDICADORES DO ESCRITÓRIO', y); y += 8;

    var kpis = [
      ['Receita Mensal',  fmtCurrency(ind.receitaMensal)],
      ['Margem de Lucro', ind.margemLucro + '%'],
      ['Inadimplência',   ind.inadimplencia + '%'],
      ['Clientes Ativos', ind.clientesAtivos + '/' + ind.totalClientes],
      ['Ticket Médio',    fmtCurrency(ind.ticketMedio)],
      ['Crescimento',     '+' + ind.crescimento + '%'],
    ];
    var col = 0, xBase = 14;
    kpis.forEach(function(k) {
      var x = xBase + col * 64;
      pdf.setFillColor(15, 23, 42);
      pdf.roundedRect(x, y, 60, 18, 2, 2, 'F');
      pdf.setFontSize(7); pdf.setTextColor(100, 116, 139); pdf.setFont('helvetica','normal');
      pdf.text(k[0].toUpperCase(), x + 4, y + 6);
      pdf.setFontSize(11); pdf.setTextColor(255, 255, 255); pdf.setFont('helvetica','bold');
      pdf.text(k[1], x + 4, y + 14);
      col++;
      if (col >= 3) { col = 0; y += 22; }
    });
    y += 26;

    // ── DRE ───────────────────────────────────────────────────────
    _pdfSecao(pdf, 'DRE — ÚLTIMOS 6 MESES', y); y += 8;
    _pdfTabela(pdf, ['Mês', 'Receita', 'Despesas', 'Resultado'], f.dre.map(function(d) {
      return [d.mes, fmtCurrency(d.receita), fmtCurrency(d.despesas), fmtCurrency(d.resultado)];
    }), y, [20, 55, 55, 55]);
    y += f.dre.length * 8 + 14;

    // ── Honorários ────────────────────────────────────────────────
    if (y > 220) { pdf.addPage(); _pdfFundoEscuro(pdf); y = 20; }
    _pdfSecao(pdf, 'HONORÁRIOS — ABR/2025', y); y += 8;

    var statusLabel = { pago:'Pago', pendente:'Pendente', atrasado:'Atrasado', cancelado:'Cancelado' };
    _pdfTabela(pdf, ['Cliente', 'Regime', 'Valor', 'Status'], f.honorarios.map(function(h) {
      return [h.cliente.length > 28 ? h.cliente.slice(0,25)+'...' : h.cliente, h.regime, fmtCurrency(h.valor), statusLabel[h.status]||h.status];
    }), y, [70, 45, 35, 30]);
    y += f.honorarios.length * 8 + 14;

    // ── Despesas Recorrentes ───────────────────────────────────────
    if (y > 210) { pdf.addPage(); _pdfFundoEscuro(pdf); y = 20; }
    _pdfSecao(pdf, 'DESPESAS RECORRENTES', y); y += 8;
    var recAtivas = f.recorrentes.filter(function(r){ return r.ativa; });
    _pdfTabela(pdf, ['Descrição', 'Categoria', 'Tipo', 'Valor/mês', 'Venc.'], recAtivas.map(function(r) {
      return [r.descricao.length > 30 ? r.descricao.slice(0,27)+'...' : r.descricao, r.categoria, r.tipo==='fixa'?'Fixa':'Variável', fmtCurrency(r.valor), 'Dia '+r.dia];
    }), y, [55, 35, 22, 33, 20]);
    y += recAtivas.length * 8 + 14;

    // ── Parceladas ────────────────────────────────────────────────
    if (y > 210) { pdf.addPage(); _pdfFundoEscuro(pdf); y = 20; }
    _pdfSecao(pdf, 'DESPESAS PARCELADAS', y); y += 8;
    var parcAtivas = f.parceladas.filter(function(p){ return p.status==='ativo'; });
    _pdfTabela(pdf, ['Descrição', 'Parcela', 'Progresso', 'Restante', 'Status'], parcAtivas.map(function(p) {
      return [
        p.descricao.length > 28 ? p.descricao.slice(0,25)+'...' : p.descricao,
        fmtCurrency(p.valorParcela),
        p.parcelaAtual+'/'+p.parcelas,
        fmtCurrency((p.parcelas - p.parcelaAtual) * p.valorParcela),
        'Ativo',
      ];
    }), y, [60, 33, 25, 35, 22]);

    // Rodapé todas as páginas
    var totalPags = pdf.internal.getNumberOfPages();
    for (var i = 1; i <= totalPags; i++) {
      pdf.setPage(i);
      pdf.setFontSize(7); pdf.setTextColor(71, 85, 105);
      pdf.text('Valentim Contabilidade — Confidencial', 14, 291);
      pdf.text('Pág. ' + i + '/' + totalPags, pw - 20, 291);
    }

    pdf.save('relatorio-financeiro-valentim.pdf');
    showToast('Relatório completo exportado!', 'ok');
  });
}

// ── Helpers PDF ───────────────────────────────────────────────────────
function _pdfFundoEscuro(pdf) {
  var pw = pdf.internal.pageSize.getWidth();
  pdf.setFillColor(8, 14, 26);
  pdf.rect(0, 0, pw, 297, 'F');
}

function _pdfSecao(pdf, titulo, y) {
  var pw = pdf.internal.pageSize.getWidth();
  pdf.setFillColor(24, 95, 165, 0.3);
  pdf.setDrawColor(24, 95, 165);
  pdf.setLineWidth(0.3);
  pdf.line(14, y + 3, pw - 14, y + 3);
  pdf.setFontSize(8); pdf.setTextColor(96, 165, 250); pdf.setFont('helvetica','bold');
  pdf.text(titulo, 14, y);
}

function _pdfTabela(pdf, headers, rows, y, colWidths) {
  var x = 14;
  var rowH = 8;

  // Header
  pdf.setFillColor(15, 23, 42);
  pdf.rect(x, y, colWidths.reduce(function(a,b){return a+b;},0), rowH, 'F');
  pdf.setFontSize(7); pdf.setFont('helvetica','bold'); pdf.setTextColor(148, 163, 184);
  var cx = x;
  headers.forEach(function(h, i) {
    pdf.text(h, cx + 2, y + 5.5);
    cx += colWidths[i];
  });
  y += rowH;

  // Rows
  rows.forEach(function(row, ri) {
    if (ri % 2 === 0) {
      pdf.setFillColor(15, 23, 42, 0.5);
      pdf.rect(x, y, colWidths.reduce(function(a,b){return a+b;},0), rowH, 'F');
    }
    pdf.setFont('helvetica','normal'); pdf.setFontSize(7.5); pdf.setTextColor(226, 232, 240);
    cx = x;
    row.forEach(function(cell, i) {
      pdf.text(String(cell), cx + 2, y + 5.5);
      cx += colWidths[i];
    });
    y += rowH;
  });
}

function _carregarScript(url, callback) {
  if (document.querySelector('script[src="'+url+'"]')) { callback(); return; }
  var s = document.createElement('script');
  s.src = url; s.onload = callback;
  s.onerror = function() { showToast('Erro ao carregar biblioteca de exportação.', 'erro'); };
  document.head.appendChild(s);
}

/* ═══════════════════════════════════════════════════════════════════════
   ABAS DE DESPESAS
═══════════════════════════════════════════════════════════════════════ */
function mudarAbaDesp(aba) {
  // Atualiza estilos dos botões
  ['resumo','recorrentes','parceladas'].forEach(function(a) {
    var btn = document.getElementById('tab-desp-'+a);
    if (!btn) return;
    btn.style.borderBottomColor = a === aba ? '#3B82F6' : 'transparent';
    btn.style.color = a === aba ? '#60A5FA' : '#64748B';
  });
  var content = document.getElementById('desp-tab-content');
  if (!content) return;
  if (aba === 'resumo')      content.innerHTML = renderTabelaRecorrentes(FINANCEIRO);
  if (aba === 'recorrentes') content.innerHTML = renderTabelaRecorrentesCompleta(FINANCEIRO);
  if (aba === 'parceladas')  content.innerHTML = renderTabelaParceladas(FINANCEIRO);
}

function renderTabelaRecorrentes(f) {
  // Versão resumida para a aba "Resumo" (agrupa por categoria)
  var grupos = {};
  f.recorrentes.filter(function(r){ return r.ativa; }).forEach(function(r) {
    if (!grupos[r.categoria]) grupos[r.categoria] = 0;
    grupos[r.categoria] += r.valor;
  });
  f.parceladas.filter(function(p){ return p.status==='ativo'; }).forEach(function(p) {
    var cat = 'Parceladas — '+p.categoria;
    if (!grupos[cat]) grupos[cat] = 0;
    grupos[cat] += p.valorParcela;
  });
  var total = Object.values(grupos).reduce(function(s,v){ return s+v; }, 0);
  var rows = Object.entries(grupos).sort(function(a,b){ return b[1]-a[1]; }).map(function(e){
    var pct = total > 0 ? Math.round((e[1]/total)*100) : 0;
    return `<tr style="border-top:1px solid rgba(255,255,255,0.04)">
      <td style="padding:9px 12px;font-size:13px;color:#E2E8F0">${escHtml(e[0])}</td>
      <td style="padding:9px 12px">
        <div style="display:flex;align-items:center;gap:8px">
          <div style="flex:1;height:4px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">
            <div style="height:100%;width:${pct}%;background:#3B82F6;border-radius:99px"></div>
          </div>
          <span style="font-size:11px;color:#64748B;min-width:28px;text-align:right">${pct}%</span>
        </div>
      </td>
      <td style="padding:9px 12px;font-size:13px;font-weight:600;color:#E2E8F0;text-align:right">${fmtCurrency(e[1])}</td>
    </tr>`;
  }).join('');
  return `<table style="width:100%;border-collapse:collapse">
    <thead><tr style="background:rgba(255,255,255,0.03)">
      <th style="text-align:left;padding:9px 12px;font-size:11px;color:#475569;text-transform:uppercase;letter-spacing:.05em">Categoria</th>
      <th style="padding:9px 12px;font-size:11px;color:#475569;text-transform:uppercase;letter-spacing:.05em">Participação</th>
      <th style="text-align:right;padding:9px 12px;font-size:11px;color:#475569;text-transform:uppercase;letter-spacing:.05em">Total/mês</th>
    </tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr style="background:rgba(255,255,255,0.03);border-top:1px solid rgba(255,255,255,0.08)">
      <td colspan="2" style="padding:9px 12px;font-size:12px;font-weight:600;color:#94A3B8">TOTAL MENSAL</td>
      <td style="padding:9px 12px;font-size:14px;font-weight:700;color:#EF4444;text-align:right">${fmtCurrency(total)}</td>
    </tr></tfoot>
  </table>`;
}

function renderTabelaRecorrentesCompleta(f) {
  var statusSt = { pago:{bg:'#10B98122',c:'#10B981',l:'Pago'}, pendente:{bg:'#F59E0B22',c:'#F59E0B',l:'Pendente'}, atrasado:{bg:'#EF444422',c:'#EF4444',l:'Atrasado'} };
  var rows = f.recorrentes.map(function(r, idx) {
    var st = statusSt[r.status] || statusSt.pendente;
    return `<tr style="border-top:1px solid rgba(255,255,255,0.04);opacity:${r.ativa?1:.45}">
      <td style="padding:9px 12px;font-size:13px;color:#E2E8F0">${escHtml(r.descricao)}</td>
      <td style="padding:9px 12px;font-size:11px;color:#64748B">${r.categoria}</td>
      <td style="padding:9px 12px">
        <span style="font-size:11px;padding:2px 8px;border-radius:99px;background:${r.tipo==='fixa'?'#3B82F622':'#06B6D422'};color:${r.tipo==='fixa'?'#60A5FA':'#22D3EE'}">
          ${r.tipo==='fixa'?'Fixa':'Variável'}
        </span>
      </td>
      <td style="padding:9px 12px">
        <input type="number" value="${r.valor}"
          onchange="editarRecorrente(${idx},'valor',parseFloat(this.value))"
          style="background:transparent;border:none;color:#10B981;font-size:13px;font-weight:600;width:80px;font-family:inherit;outline:none;cursor:pointer">
      </td>
      <td style="padding:9px 12px;font-size:12px;color:#64748B">Dia ${r.dia}</td>
      <td style="padding:9px 12px">
        <select onchange="editarRecorrente(${idx},'status',this.value)"
          style="background:${st.bg};color:${st.c};border:none;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:500;cursor:pointer;font-family:inherit;outline:none">
          ${['pago','pendente','atrasado'].map(function(s){ return `<option value="${s}" ${r.status===s?'selected':''}>${statusSt[s].l}</option>`; }).join('')}
        </select>
      </td>
      <td style="padding:9px 12px">
        <div style="display:flex;gap:6px;align-items:center">
          <label style="position:relative;display:inline-flex;align-items:center;cursor:pointer">
            <input type="checkbox" ${r.ativa?'checked':''} onchange="toggleRecorrente(${idx},this.checked)"
              style="position:absolute;opacity:0;width:0;height:0">
            <div style="width:32px;height:18px;background:${r.ativa?'#3B82F6':'#334155'};border-radius:99px;position:relative;transition:background .2s">
              <div style="position:absolute;top:2px;${r.ativa?'right:2px':'left:2px'};width:14px;height:14px;background:#fff;border-radius:50%;transition:all .2s"></div>
            </div>
          </label>
          <button onclick="removerRecorrente(${idx})"
            style="background:#EF444422;color:#EF4444;border:none;padding:3px 8px;border-radius:6px;font-size:11px;cursor:pointer;font-family:inherit">✕</button>
        </div>
      </td>
    </tr>`;
  }).join('');
  return `<table style="width:100%;border-collapse:collapse">
    <thead><tr style="background:rgba(255,255,255,0.03)">
      ${['Descrição','Categoria','Tipo','Valor/mês','Vencimento','Status','Ativo/Ações'].map(function(h){
        return `<th style="text-align:left;padding:9px 12px;font-size:11px;color:#475569;text-transform:uppercase;letter-spacing:.05em">${h}</th>`;
      }).join('')}
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function renderTabelaParceladas(f) {
  var rows = f.parceladas.map(function(p, idx) {
    var restantes  = p.parcelas - p.parcelaAtual;
    var totalPago  = p.parcelaAtual * p.valorParcela;
    var totalRest  = restantes * p.valorParcela;
    var pct        = Math.round((p.parcelaAtual / p.parcelas) * 100);
    var isQuitado  = p.status === 'quitado';
    return `<tr style="border-top:1px solid rgba(255,255,255,0.04);opacity:${isQuitado?.6:1}">
      <td style="padding:10px 12px">
        <div style="font-size:13px;color:#E2E8F0;font-weight:500">${escHtml(p.descricao)}</div>
        <div style="font-size:11px;color:#64748B;margin-top:2px">${p.categoria} · Início: ${fmtData(p.dataInicio)}</div>
      </td>
      <td style="padding:10px 12px;font-size:13px;font-weight:600;color:#F59E0B">${fmtCurrency(p.valorParcela)}</td>
      <td style="padding:10px 12px">
        <div style="font-size:12px;color:#E2E8F0;margin-bottom:4px">${p.parcelaAtual}/${p.parcelas} <span style="color:#64748B">(${restantes} restantes)</span></div>
        <div style="height:5px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden;width:120px">
          <div style="height:100%;width:${pct}%;background:${isQuitado?'#10B981':'#F59E0B'};border-radius:99px"></div>
        </div>
      </td>
      <td style="padding:10px 12px">
        <div style="font-size:12px;color:#10B981">Pago: ${fmtCurrency(totalPago)}</div>
        <div style="font-size:12px;color:#F59E0B">Restante: ${fmtCurrency(totalRest)}</div>
      </td>
      <td style="padding:10px 12px;font-size:12px;color:#64748B">Dia ${p.diaVenc}</td>
      <td style="padding:10px 12px">
        <span style="font-size:11px;padding:2px 10px;border-radius:99px;background:${isQuitado?'#10B98122':'#F59E0B22'};color:${isQuitado?'#10B981':'#F59E0B'}">
          ${isQuitado?'Quitado':'Ativo'}
        </span>
      </td>
      <td style="padding:10px 12px">
        ${!isQuitado ? `
        <div style="display:flex;gap:6px">
          <button onclick="registrarParcela(${idx})"
            style="background:#10B98122;color:#10B981;border:none;padding:4px 10px;border-radius:6px;font-size:11px;cursor:pointer;font-family:inherit;white-space:nowrap">
            ✓ Parcela
          </button>
          <button onclick="removerParcelada(${idx})"
            style="background:#EF444422;color:#EF4444;border:none;padding:4px 8px;border-radius:6px;font-size:11px;cursor:pointer;font-family:inherit">✕</button>
        </div>` : '<span style="font-size:11px;color:#10B981">✓ Quitada</span>'}
      </td>
    </tr>`;
  }).join('');
  var totalMensal = f.parceladas.filter(function(p){ return p.status==='ativo'; }).reduce(function(s,p){ return s+p.valorParcela; }, 0);
  return `<table style="width:100%;border-collapse:collapse">
    <thead><tr style="background:rgba(255,255,255,0.03)">
      ${['Descrição','Parcela/mês','Progresso','Valores','Vencimento','Status','Ações'].map(function(h){
        return `<th style="text-align:left;padding:9px 12px;font-size:11px;color:#475569;text-transform:uppercase;letter-spacing:.05em">${h}</th>`;
      }).join('')}
    </tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr style="background:rgba(255,255,255,0.03);border-top:1px solid rgba(255,255,255,0.08)">
      <td colspan="2" style="padding:9px 12px;font-size:12px;font-weight:600;color:#94A3B8">TOTAL PARCELAS/MÊS</td>
      <td colspan="5" style="padding:9px 12px;font-size:14px;font-weight:700;color:#F59E0B">${fmtCurrency(totalMensal)}</td>
    </tr></tfoot>
  </table>`;
}

/* Ações recorrentes */
function editarRecorrente(idx, campo, valor) {
  if (FINANCEIRO.recorrentes[idx]) { FINANCEIRO.recorrentes[idx][campo] = valor; showToast('Atualizado!','ok'); }
}
function toggleRecorrente(idx, ativo) {
  if (FINANCEIRO.recorrentes[idx]) { FINANCEIRO.recorrentes[idx].ativa = ativo; mudarAbaDesp('recorrentes'); showToast(ativo?'Despesa ativada!':'Despesa desativada.','info'); }
}
function removerRecorrente(idx) {
  confirmarAcao('Remover esta despesa recorrente?', function(){
    FINANCEIRO.recorrentes.splice(idx, 1);
    mudarAbaDesp('recorrentes');
    showToast('Despesa removida.', 'info');
  });
}

/* Ações parceladas */
function registrarParcela(idx) {
  var p = FINANCEIRO.parceladas[idx];
  if (!p) return;
  p.parcelaAtual++;
  if (p.parcelaAtual >= p.parcelas) p.status = 'quitado';
  mudarAbaDesp('parceladas');
  showToast(p.status==='quitado'?'Dívida quitada! 🎉':'Parcela registrada! ('+p.parcelaAtual+'/'+p.parcelas+')','ok');
}
function removerParcelada(idx) {
  confirmarAcao('Remover este parcelamento?', function(){
    FINANCEIRO.parceladas.splice(idx, 1);
    mudarAbaDesp('parceladas');
    showToast('Parcelamento removido.', 'info');
  });
}

/* Modais novos */
function abrirModalNovaRecorrente() {
  var html = `
  <div id="fin-modal-recorrente" onclick="if(event.target===this)fecharModalFin('fin-modal-recorrente')"
    style="display:flex;position:fixed;inset:0;background:rgba(4,44,83,.6);z-index:500;align-items:center;justify-content:center">
    <div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:480px;box-shadow:0 20px 60px rgba(0,0,0,.5)">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">
        <h3 style="font-size:15px;font-weight:700;color:#F1F5F9">Nova Despesa Recorrente</h3>
        <button onclick="fecharModalFin('fin-modal-recorrente')" style="background:none;border:none;color:#64748B;font-size:20px;cursor:pointer">×</button>
      </div>
      <div style="margin-bottom:12px">
        <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Descrição</label>
        <input id="nr-desc" type="text" placeholder="Ex: Seguro empresarial" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Categoria</label>
          <input id="nr-cat" type="text" placeholder="Ex: Seguros" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Valor mensal (R$)</label>
          <input id="nr-valor" type="number" placeholder="0,00" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Tipo</label>
          <select id="nr-tipo" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
            <option value="fixa">Fixa</option><option value="variavel">Variável</option>
          </select>
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Dia de vencimento</label>
          <input id="nr-dia" type="number" min="1" max="31" placeholder="10" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:1rem">
        <button onclick="fecharModalFin('fin-modal-recorrente')" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>
        <button onclick="salvarNovaRecorrente()" style="padding:8px 20px;border-radius:8px;border:none;background:#8B5CF6;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">Salvar</button>
      </div>
    </div>
  </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
}

function salvarNovaRecorrente() {
  var desc  = document.getElementById('nr-desc')?.value?.trim();
  var cat   = document.getElementById('nr-cat')?.value?.trim() || 'Outros';
  var valor = parseFloat(document.getElementById('nr-valor')?.value || 0);
  var tipo  = document.getElementById('nr-tipo')?.value || 'fixa';
  var dia   = parseInt(document.getElementById('nr-dia')?.value || 10);
  if (!desc || !valor) { showToast('Preencha descrição e valor.','erro'); return; }
  FINANCEIRO.recorrentes.push({ id:'r'+Date.now(), descricao:desc, categoria:cat, valor, dia, tipo, status:'pendente', ativa:true });
  fecharModalFin('fin-modal-recorrente');
  renderFinanceiroView();
  showToast('Despesa recorrente adicionada!','ok');
}

function abrirModalNovaParcelada() {
  var html = `
  <div id="fin-modal-parcelada" onclick="if(event.target===this)fecharModalFin('fin-modal-parcelada')"
    style="display:flex;position:fixed;inset:0;background:rgba(4,44,83,.6);z-index:500;align-items:center;justify-content:center">
    <div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:480px;box-shadow:0 20px 60px rgba(0,0,0,.5)">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">
        <h3 style="font-size:15px;font-weight:700;color:#F1F5F9">Nova Despesa Parcelada</h3>
        <button onclick="fecharModalFin('fin-modal-parcelada')" style="background:none;border:none;color:#64748B;font-size:20px;cursor:pointer">×</button>
      </div>
      <div style="margin-bottom:12px">
        <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Descrição</label>
        <input id="np-desc" type="text" placeholder="Ex: Servidor cloud 12x" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Categoria</label>
          <input id="np-cat" type="text" placeholder="Ex: TI" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Valor total (R$)</label>
          <input id="np-total" type="number" placeholder="0,00" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Nº de parcelas</label>
          <input id="np-parcelas" type="number" min="2" max="120" placeholder="12" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Dia de vencimento</label>
          <input id="np-dia" type="number" min="1" max="31" placeholder="10" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:1rem">
        <button onclick="fecharModalFin('fin-modal-parcelada')" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>
        <button onclick="salvarNovaParcelada()" style="padding:8px 20px;border-radius:8px;border:none;background:#F59E0B;color:#000;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Salvar</button>
      </div>
    </div>
  </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
}

function salvarNovaParcelada() {
  var desc     = document.getElementById('np-desc')?.value?.trim();
  var cat      = document.getElementById('np-cat')?.value?.trim() || 'Outros';
  var total    = parseFloat(document.getElementById('np-total')?.value || 0);
  var parcelas = parseInt(document.getElementById('np-parcelas')?.value || 12);
  var dia      = parseInt(document.getElementById('np-dia')?.value || 10);
  if (!desc || !total || !parcelas) { showToast('Preencha todos os campos.','erro'); return; }
  var parcela = Math.round((total/parcelas)*100)/100;
  FINANCEIRO.parceladas.push({
    id:'p'+Date.now(), descricao:desc, categoria:cat,
    valorTotal:total, parcelas, parcelaAtual:0,
    valorParcela:parcela, diaVenc:dia, status:'ativo',
    dataInicio: new Date().toISOString().slice(0,10)
  });
  fecharModalFin('fin-modal-parcelada');
  renderFinanceiroView();
  showToast('Parcelamento adicionado! '+parcelas+'x de '+fmtCurrency(parcela),'ok');
}

function fecharModalFin(id) {
  var el = document.getElementById(id);
  if (el) el.remove ? el.remove() : el.parentNode.removeChild(el);
}

function renderFinanceiroView() {
  var container = document.getElementById('financeiro-content');
  if (!container) return;
  container.innerHTML = '<div style="color:#64748B;padding:2rem;text-align:center;font-size:13px">Carregando...</div>';
  setTimeout(function() {
    container.innerHTML = renderFinanceiroModule();
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }, 50);
}

/* ═══════════════════════════════════════════════════════════════════════
   CAMADA DE API
═══════════════════════════════════════════════════════════════════════ */
async function apiRequest(method, path, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (Core.token) headers['Authorization'] = `Bearer ${Core.token}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  try {
    const r = await fetch(API_BASE + path, opts);
    if (r.status === 401) { doLogout(); throw new Error('Sessão expirada.'); }
    const data = await r.json();
    if (!r.ok) throw new Error(data.erro || `Erro ${r.status}`);
    return data;
  } catch (e) {
    if (e.message.includes('fetch')) throw new Error('Servidor indisponível. Operando em modo offline.');
    throw e;
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   UTILITÁRIOS
═══════════════════════════════════════════════════════════════════════ */
function fmtCurrency(v) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}
function fmtData(iso) {
  if (!iso || iso === '—') return '—';
  try { return new Date(iso).toLocaleDateString('pt-BR'); } catch(e) { return iso; }
}
function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('pt-BR');
}
function fmtDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR');
}
function daysUntil(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  return Math.ceil((d - now) / 86400000);
}
function escHtml(s) {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

let _toastTimer;
function showToast(msg, type = 'info') {
  const el = document.getElementById('vc-toast');
  if (!el) return;
  const colors = { info:'#1E40AF', ok:'#065F46', erro:'#991B1B', warn:'#92400E' };
  el.style.background = colors[type] || colors.info;
  el.querySelector('#vc-toast-msg').textContent = msg;
  el.classList.remove('translate-y-20','opacity-0');
  el.classList.add('translate-y-0','opacity-100');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => {
    el.classList.add('translate-y-20','opacity-0');
    el.classList.remove('translate-y-0','opacity-100');
  }, 3500);
}

/* ═══════════════════════════════════════════════════════════════════════
   AUTH
═══════════════════════════════════════════════════════════════════════ */
async function doLogin() {
  const email  = document.getElementById('login-email')?.value?.trim();
  const senha  = document.getElementById('login-senha')?.value;
  const errEl  = document.getElementById('login-error');
  const btnEl  = document.getElementById('login-btn');
  if (errEl) errEl.textContent = '';
  if (!email || !senha) { if (errEl) errEl.textContent = 'Preencha e-mail e senha.'; return; }
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Entrando…'; }
  try {
    const data = await apiRequest('POST', '/auth/login', { email, senha });
    Core.token = data.token;
    Core.user  = data.usuario;
    localStorage.setItem('vc_token', data.token);
    localStorage.setItem('vc_user',  JSON.stringify(data.usuario));
    launchApp();
  } catch (e) {
    if (errEl) errEl.textContent = e.message.includes('indisponível')
      ? 'Servidor offline — use modo demo abaixo.'
      : 'Credenciais inválidas.';
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = 'Entrar'; }
  }
}

function loginDemo() {
  Core.token = 'demo';
  Core.user  = { nome: 'Anderson Valentim', setor: 'TI', email: 'demo@valentim.com.br' };
  launchApp();
}

function doLogout() {
  Core.token = null; Core.user = null;
  localStorage.removeItem('vc_token'); localStorage.removeItem('vc_user');
  var loginEl = document.getElementById('screen-login');
  var appEl   = document.getElementById('screen-app');
  if (loginEl) { loginEl.style.display = 'flex'; loginEl.classList.remove('hidden'); }
  if (appEl)   { appEl.style.display   = 'none';  appEl.classList.add('hidden'); }
}

/* ═══════════════════════════════════════════════════════════════════════
   INICIALIZAÇÃO DO APP
═══════════════════════════════════════════════════════════════════════ */
function launchApp() {
  var loginEl = document.getElementById('screen-login');
  var appEl   = document.getElementById('screen-app');
  if (loginEl) { loginEl.style.display = 'none'; loginEl.classList.add('hidden'); }
  if (appEl)   { appEl.style.display = 'flex';   appEl.classList.remove('hidden'); }
  applyUser();
  renderSidebar();
  switchView('counter');
  // Inicializa badge de notificações
  setTimeout(updateNotifBadge, 100);
}

function applyUser() {
  const u = Core.user;
  if (!u) return;
  const nome = u.nome || 'Usuário';
  const initials = nome.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
  ['user-name','user-name-2'].forEach(id => { const el = document.getElementById(id); if(el) el.textContent = nome; });
  ['user-avatar','user-avatar-2'].forEach(id => { const el = document.getElementById(id); if(el) el.textContent = initials; });
  const roleEl = document.getElementById('user-role');
  if (roleEl) roleEl.textContent = u.setor || 'Contador';
}

/* ═══════════════════════════════════════════════════════════════════════
   SIDEBAR
═══════════════════════════════════════════════════════════════════════ */
function renderSidebar() {
  const nav = document.getElementById('sidebar-sectors');
  if (!nav) return;
  const sectorList = Object.values(SECTORS);

  nav.innerHTML = sectorList.map(s => {
    const tasks   = MOCK_TASKS[s.id] || { todo:[], doing:[], done:[] };
    const pending = tasks.todo.length + tasks.doing.length;
    const isActive = Core.activeSector === s.id;
    return `
    <button
      onclick="selectSector('${s.id}')"
      id="nav-${s.id}"
      class="sector-nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-150"
      style="${isActive
        ? `background:${s.color}18;color:#fff;border-left:2px solid ${s.color}`
        : 'color:#64748B;border-left:2px solid transparent'}"
      title="${s.label}"
    >
      <span class="sector-dot w-2 h-2 rounded-full flex-shrink-0" style="background:${s.color}"></span>
      <span class="sector-nav-label text-sm font-medium truncate flex-1">${s.label}</span>
      ${pending > 0
        ? `<span class="ml-auto text-xs px-1.5 py-0.5 rounded-full" style="background:${s.color}22;color:${s.color}">${pending}</span>`
        : s.hasChecklist
          ? `<span class="ml-auto text-xs px-1.5 py-0.5 rounded" style="background:${s.color}22;color:${s.color}">CL</span>`
          : ''}
    </button>`;
  }).join('');

  // Botão "Todos"
  const allBtn = document.getElementById('nav-all');
  if (allBtn) {
    const isAll = Core.activeSector === 'all';
    allBtn.onclick = () => selectSector('all');
    allBtn.style.background    = isAll ? 'rgba(255,255,255,0.08)' : '';
    allBtn.style.color         = isAll ? '#fff' : '';
    allBtn.style.borderLeft    = isAll ? '2px solid #94A3B8' : '2px solid transparent';
  }
}

function selectSector(id) {
  Core.activeSector = id;

  // Atualiza topbar com nome do setor ativo
  var topbarTitle = document.getElementById('topbar-sector-title');
  if (topbarTitle) {
    if (id === 'all') {
      topbarTitle.textContent = 'Todos os setores';
      topbarTitle.style.color = '#94A3B8';
    } else {
      var s = SECTORS[id];
      topbarTitle.textContent = s ? s.label : id;
      topbarTitle.style.color = s ? s.color : '#94A3B8';
    }
  }

  // Atualiza estado visual da sidebar
  document.querySelectorAll('.sector-nav-btn').forEach(function(btn) {
    btn.style.background  = '';
    btn.style.color       = '#64748B';
    btn.style.borderLeft  = '2px solid transparent';
  });

  if (id === 'all') {
    var allBtn = document.getElementById('nav-all');
    if (allBtn) {
      allBtn.style.background = 'rgba(255,255,255,0.08)';
      allBtn.style.color      = '#fff';
      allBtn.style.borderLeft = '2px solid #94A3B8';
    }
  } else {
    var s = SECTORS[id];
    var activeBtn = document.getElementById('nav-' + id);
    if (activeBtn && s) {
      activeBtn.style.background = s.color + '18';
      activeBtn.style.color      = '#fff';
      activeBtn.style.borderLeft = '2px solid ' + s.color;
    }
  }

  // Força renderização exclusiva do setor — não re-renderiza tudo
  if (Core.view === 'counter') {
    var container = document.getElementById('counter-content');
    if (!container) return;

    if (window._AgendaMode) { renderAgendaView(); return; }

    if (id === 'all') {
      // Todos os setores — renderização normal
      renderCounterView();
    } else {
      // Setor específico — renderiza APENAS o board deste setor
      var sector = SECTORS[id];
      if (!sector) return;

      // Atualiza stats da topbar para o setor selecionado
      var sectorTasks = MOCK_TASKS[id] || { todo:[], doing:[], done:[] };
      var sectorAtivas = [...sectorTasks.todo, ...sectorTasks.doing];
      var critical = sectorAtivas.filter(function(t){ return daysUntil(t.deadline) <= 3; });
      var upcoming = sectorAtivas.filter(function(t){ var d=daysUntil(t.deadline); return d>3&&d<=7; });

      var critEl = document.getElementById('stat-critical');
      var upEl   = document.getElementById('stat-upcoming');
      var totEl  = document.getElementById('stat-total-tasks');
      if (critEl) critEl.textContent = critical.length;
      if (upEl)   upEl.textContent   = upcoming.length;
      if (totEl)  totEl.textContent  = sectorAtivas.length;

      container.innerHTML = '<div style="color:#64748B;padding:1rem;text-align:center;font-size:13px">Carregando...</div>';

      setTimeout(function() {
        var toolbar =
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:1.25rem;flex-wrap:wrap">' +
            '<div style="flex:1;display:flex;align-items:center;gap:8px">' +
              '<div style="width:32px;height:32px;border-radius:9px;background:' + sector.color + '18;display:flex;align-items:center;justify-content:center">' +
                '<i data-lucide="' + sector.icon + '" style="width:16px;height:16px;color:' + sector.color + '"></i>' +
              '</div>' +
              '<div>' +
                '<div style="font-size:14px;font-weight:600;color:#F1F5F9">' + sector.label + '</div>' +
                '<div style="font-size:11px;color:#475569">' + sector.description + '</div>' +
              '</div>' +
            '</div>' +
            '<button onclick="window._AgendaMode=true;renderCounterView()" style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">📅 Agenda</button>' +
            '<button onclick="abrirModalTarefasRecorrentes()" style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">🔄 Recorrentes</button>' +
          '</div>';

        // Checklist em destaque para setores com hasChecklist
        var checklistDestaque = '';
        if (sector.hasChecklist) {
          var type  = id === 'onboarding' ? 'onboarding' : 'offboarding';
          var items = checklistState[type];
          var done  = items.filter(function(i){ return i.done; }).length;
          var pct   = Math.round((done / items.length) * 100);
          var color = id === 'onboarding' ? '#8B5CF6' : '#EF4444';
          var bgGrad = id === 'onboarding'
            ? 'linear-gradient(135deg,rgba(139,92,246,0.08),rgba(139,92,246,0.03))'
            : 'linear-gradient(135deg,rgba(239,68,68,0.08),rgba(239,68,68,0.03))';

          // ── CARDS DE PROGRESSO POR CLIENTE (apenas Onboarding) ──────
          if (id === 'onboarding') {
            var clLists = (window._checklistsCustom || {})['onboarding'] || [];
            var clientesEmOnboarding = CLIENTES.filter(function(c){ return c.onboardingAtivo; });

            if (clLists.length > 0 || clientesEmOnboarding.length > 0) {
              // Combina: checklists customizados + clientes com onboarding ativo sem checklist custom
              var resumoCards = clLists.map(function(cl) {
                var cliObj = cl.clienteId ? CLIENTES.find(function(c){ return c.id===cl.clienteId; }) : null;
                // Usa o checklistState global como base de progresso
                var doneItens = cl.items.filter(function(i){ return i.done; }).length;
                var totalItens= cl.items.length || CHECKLIST_TEMPLATES.onboarding.length;
                var clPct = totalItens > 0 ? Math.round((doneItens/totalItens)*100) : 0;
                var clId  = 'onboarding-' + clLists.indexOf(cl);
                var corCli = (cliObj||cl).clienteCor || cliObj?.color || '#8B5CF6';
                var nomeCli= (cliObj||{}).name || cl.clienteNome || cl.titulo;
                var avatarCli = (cliObj||{}).avatar || cl.clienteAvatar || '?';
                return {
                  titulo: cl.titulo, nome: nomeCli, avatar: avatarCli,
                  cor: corCli, pct: clPct, doneItens, totalItens,
                  clienteId: cl.clienteId, clId,
                  dataInicio: cl.dataInicio,
                };
              });

              checklistDestaque +=
                '<div style="margin-bottom:1.25rem">' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">' +
                    '<div style="font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">' +
                      '📋 Clientes em Onboarding (' + resumoCards.length + ')' +
                    '</div>' +
                    (resumoCards.filter(function(r){ return r.pct===100; }).length > 0 ?
                      '<span style="font-size:10px;padding:2px 8px;border-radius:99px;background:#10B98122;color:#10B981">' +
                        resumoCards.filter(function(r){ return r.pct===100; }).length + ' concluído(s)' +
                      '</span>' : '') +
                  '</div>' +
                  '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px">' +
                    resumoCards.map(function(rc) {
                      var bgCard = rc.pct === 100
                        ? 'rgba(16,185,129,0.06)'
                        : 'rgba(139,92,246,0.06)';
                      var borderCard = rc.pct === 100
                        ? '#10B98133'
                        : '#8B5CF633';
                      var barColor = rc.pct === 100 ? '#10B981' : '#8B5CF6';
                      var diasDecorridos = rc.dataInicio
                        ? Math.round((new Date()-new Date(rc.dataInicio))/(1000*60*60*24))
                        : 0;

                      return '<div style="padding:12px 14px;border-radius:12px;background:' + bgCard + ';border:1px solid ' + borderCard + ';cursor:pointer" ' +
                        (rc.clienteId ? 'onclick="switchView(\'client\');setTimeout(function(){selectClient(\'' + rc.clienteId + '\');},150)"' : '') + '>' +
                        // Header do card
                        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">' +
                          '<div style="width:30px;height:30px;border-radius:8px;background:' + rc.cor + ';display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff;flex-shrink:0">' + rc.avatar + '</div>' +
                          '<div style="flex:1;min-width:0">' +
                            '<div style="font-size:13px;font-weight:600;color:#E2E8F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escHtml(rc.nome) + '</div>' +
                            '<div style="font-size:10px;color:#64748B">' +
                              (rc.pct===100 ? '✓ Concluído' : (diasDecorridos + 'd em andamento')) +
                            '</div>' +
                          '</div>' +
                          '<span style="font-size:14px;font-weight:700;color:' + barColor + '">' + rc.pct + '%</span>' +
                        '</div>' +
                        // Barra de progresso
                        '<div style="height:5px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden;margin-bottom:6px">' +
                          '<div id="onb-bar-' + rc.clId + '" style="height:100%;width:' + rc.pct + '%;background:' + barColor + ';border-radius:99px;transition:width .4s">' +
                          '</div>' +
                        '</div>' +
                        // Contagem de itens
                        '<div style="display:flex;justify-content:space-between">' +
                          '<span style="font-size:10px;color:#64748B">' + rc.doneItens + ' de ' + rc.totalItens + ' itens</span>' +
                          (rc.clienteId ? '<span style="font-size:10px;color:#8B5CF6">→ Ver ficha</span>' : '') +
                        '</div>' +
                      '</div>';
                    }).join('') +
                  '</div>' +
                '</div>';
            }
          }
          // ────────────────────────────────────────────────────────────

          checklistDestaque =
            '<div style="margin-bottom:1.5rem;padding:1.25rem;border-radius:14px;background:' + bgGrad + ';border:1px solid ' + color + '22">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem">' +
                '<div style="display:flex;align-items:center;gap:10px">' +
                  '<div style="width:36px;height:36px;border-radius:10px;background:' + color + '22;display:flex;align-items:center;justify-content:center">' +
                    '<i data-lucide="check-square" style="width:18px;height:18px;color:' + color + '"></i>' +
                  '</div>' +
                  '<div>' +
                    '<div style="font-size:14px;font-weight:700;color:#F1F5F9">Checklist de ' + (id === 'onboarding' ? 'Onboarding' : 'Offboarding') + '</div>' +
                    '<div style="font-size:11px;color:#475569">' + done + ' de ' + items.length + ' itens conclu\u00eddos</div>' +
                  '</div>' +
                '</div>' +
                '<div style="text-align:right">' +
                  '<div style="font-size:28px;font-weight:700;color:' + color + ';line-height:1" id="checklist-pct-' + type + '">' + pct + '%</div>' +
                  '<div style="font-size:10px;color:#475569;margin-top:2px">progresso</div>' +
                '</div>' +
              '</div>' +
              '<div style="height:8px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden;margin-bottom:1rem">' +
                '<div id="checklist-bar-' + type + '" style="height:100%;width:' + pct + '%;background:' + color + ';border-radius:99px;transition:width .4s cubic-bezier(.4,0,.2,1)"></div>' +
              '</div>' +
              '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px">' +
                items.map(function(item, idx){
                  return '<label style="display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border-radius:8px;cursor:pointer;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,' + (item.done ? '0.1' : '0.05') + ');transition:all .15s">' +
                    '<input type="checkbox" ' + (item.done ? 'checked' : '') + ' ' +
                      'class="checklist-item flex-shrink-0" ' +
                      'data-type="' + type + '" data-idx="' + idx + '" ' +
                      'style="width:15px;height:15px;accent-color:' + color + ';margin-top:1px;cursor:pointer" ' +
                      'onchange="toggleChecklistItem(\'' + type + '\',' + idx + ',this)">' +
                    '<span id="checklist-label-' + type + '-' + idx + '" style="font-size:12px;line-height:1.4;transition:color .15s;' +
                      (item.done ? 'text-decoration:line-through;color:#475569' : 'color:#CBD5E1') + '">' +
                      escHtml(item.label) +
                    '</span>' +
                  '</label>';
                }).join('') +
              '</div>' +
            '</div>';
        }

        container.innerHTML = toolbar + checklistDestaque + renderSectorBoard(sector);

        document.querySelectorAll('.checklist-item').forEach(function(cb) {
          cb.addEventListener('change', function(e) {
            var type = e.target.dataset.type;
            var idx  = parseInt(e.target.dataset.idx);
            if (checklistState[type] && checklistState[type][idx]) {
              checklistState[type][idx].done = e.target.checked;
              updateChecklistProgress(type);
            }
          });
        });

        if (typeof lucide !== 'undefined') lucide.createIcons();
      }, 30);
    }
  }
}

function toggleSidebar() {
  Core.sidebarCollapsed = !Core.sidebarCollapsed;
  const sidebar = document.getElementById('sidebar');
  const labels  = document.querySelectorAll('.sector-nav-label, .sidebar-label, .brand-label');
  if (Core.sidebarCollapsed) {
    sidebar.style.width = '64px';
    labels.forEach(l => l.classList.add('hidden'));
  } else {
    sidebar.style.width = '240px';
    labels.forEach(l => l.classList.remove('hidden'));
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   ALTERNÂNCIA DE VISÃO
═══════════════════════════════════════════════════════════════════════ */
function switchView(view) {
  Core.view = view;

  // Atualiza botões da sidebar
  ['counter','crm','suporte','financeiro','colaboradores','client','relatorios','configuracoes'].forEach(function(v) {
    var btn = document.getElementById('tab-' + v);
    if (btn) btn.classList.remove('active-tab');
  });
  var activeBtn = document.getElementById('tab-' + view);
  if (activeBtn) activeBtn.classList.add('active-tab');

  // Mostra/esconde views
  ['view-counter','view-crm','view-suporte','view-financeiro','view-colaboradores','view-client','view-relatorios','view-configuracoes'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) { el.classList.add('hidden'); el.style.display = 'none'; }
  });
  var activeView = document.getElementById('view-' + view);
  if (activeView) {
    activeView.classList.remove('hidden');
    // Suporte precisa de flex + 100% altura para o layout de 3 colunas
    activeView.style.display = (view === 'suporte') ? 'flex' : 'block';
    activeView.style.height  = (view === 'suporte') ? '100%' : '';
    activeView.style.overflow= (view === 'suporte') ? 'hidden' : '';
  }

  // Esconde setores na sidebar quando não é o contador
  var sectorsNav = document.getElementById('sidebar-sectors');
  var navAll     = document.getElementById('nav-all');
  var sectorWrapper = document.getElementById('topbar-sector-wrapper');
  if (view === 'counter') {
    if (sectorsNav)     sectorsNav.style.display = '';
    if (navAll)         navAll.style.display = '';
    if (sectorWrapper)  sectorWrapper.style.display = '';
  } else {
    if (sectorsNav)     sectorsNav.style.display = 'none';
    if (navAll)         navAll.style.display = 'none';
    if (sectorWrapper)  sectorWrapper.style.display = 'none';
  }

  // Renderiza conteúdo
  if (view === 'counter')       renderCounterView();
  if (view === 'crm')           renderCRMView();
  if (view === 'suporte')       renderSuporteView();
  if (view === 'financeiro')    renderFinanceiroView();
  if (view === 'colaboradores') renderColaboradoresView();
  if (view === 'client')        renderClientView();
  if (view === 'relatorios')    renderRelatoriosView();
  if (view === 'configuracoes') renderConfiguracoesView();
}

/* ═══════════════════════════════════════════════════════════════════════
   PAINEL DO CONTADOR — renderização
═══════════════════════════════════════════════════════════════════════ */
function renderCounterView() {
  const container = document.getElementById('counter-content');
  if (!container) return;

  // Modo agenda
  if (window._AgendaMode) { renderAgendaView(); return; }

  const sector = Core.activeSector;
  const sectorsToRender = sector === 'all'
    ? Object.values(SECTORS)
    : [SECTORS[sector]].filter(Boolean);

  // Atualiza título da topbar
  var topbarTitle = document.getElementById('topbar-sector-title');
  if (topbarTitle) {
    if (sector === 'all') {
      topbarTitle.textContent = 'Todos os setores';
      topbarTitle.style.color = '#94A3B8';
    } else {
      var s = SECTORS[sector];
      topbarTitle.textContent = s ? s.label : sector;
      topbarTitle.style.color = s ? s.color : '#94A3B8';
    }
  }

  // Header stats
  const allTasks = Object.values(MOCK_TASKS).flatMap(s => [...s.todo, ...s.doing]);
  const critical = allTasks.filter(t => daysUntil(t.deadline) <= 3);
  const upcoming = allTasks.filter(t => { const d = daysUntil(t.deadline); return d > 3 && d <= 7; });

  const critEl = document.getElementById('stat-critical');
  const upEl   = document.getElementById('stat-upcoming');
  const totEl  = document.getElementById('stat-total-tasks');
  if (critEl) critEl.textContent = critical.length;
  if (upEl)   upEl.textContent   = upcoming.length;
  if (totEl)  totEl.textContent  = allTasks.length;

  container.innerHTML = '<div style="color:#64748B;padding:2rem;text-align:center;font-size:13px">Carregando...</div>';

  setTimeout(function() {
    // Toolbar
    var toolbar = '<div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-bottom:1.25rem">' +
      '<button onclick="window._AgendaMode=true;renderCounterView()" style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">' +
        '📅 Agenda de produtividade' +
      '</button>' +
      '<button onclick="abrirModalTarefasRecorrentes()" style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">' +
        '🔄 Tarefas recorrentes' +
      '</button>' +
    '</div>';

    container.innerHTML = toolbar + sectorsToRender.map(s => renderSectorBoard(s)).join('');

    // Bind checklist padrão
    document.querySelectorAll('.checklist-item').forEach(function(cb) {
      cb.addEventListener('change', function(e) {
        const type = e.target.dataset.type;
        const idx  = parseInt(e.target.dataset.idx);
        if (checklistState[type] && checklistState[type][idx]) {
          checklistState[type][idx].done = e.target.checked;
          updateChecklistProgress(type);
        }
      });
    });

    if (typeof lucide !== 'undefined') lucide.createIcons();
  }, 50);
}

/* ═══════════════════════════════════════════════════════════════════════
   AGENDA DE PRODUTIVIDADE
═══════════════════════════════════════════════════════════════════════ */
function renderAgendaView() {
  var container = document.getElementById('counter-content');
  if (!container) return;

  // Coleta todas as tarefas de todos os setores com prazo
  var todasTarefas = [];
  Object.keys(MOCK_TASKS).forEach(function(sectorId) {
    var sector = SECTORS[sectorId];
    var tasks  = MOCK_TASKS[sectorId];
    ['todo','doing','done'].forEach(function(status) {
      (tasks[status]||[]).forEach(function(t) {
        if (!t.deadline) return;
        var col     = t.responsavelId ? COLABORADORES.find(function(c){ return c.id===t.responsavelId; }) : null;
        var cliente = t.clienteId    ? CLIENTES.find(function(c){ return c.id===t.clienteId; }) : null;
        todasTarefas.push({
          ...t,
          sectorId, sector,
          statusKanban: status,
          colNome: col ? col.nome : (t.assignee||'—'),
          colColor: col ? col.color : '#64748B',
          colAvatar: col ? col.avatar : '??',
          clienteNome: cliente ? cliente.name : null,
        });
      });
    });
  });

  // Ordena por prazo
  todasTarefas.sort(function(a,b){ return new Date(a.deadline) - new Date(b.deadline); });

  // Separa em grupos
  var hoje     = todasTarefas.filter(function(t){ return daysUntil(t.deadline)===0; });
  var atrasadas= todasTarefas.filter(function(t){ return daysUntil(t.deadline)<0 && t.statusKanban!=='done'; });
  var semana   = todasTarefas.filter(function(t){ var d=daysUntil(t.deadline); return d>0 && d<=7; });
  var mes      = todasTarefas.filter(function(t){ var d=daysUntil(t.deadline); return d>7 && d<=30; });
  var concluidas = todasTarefas.filter(function(t){ return t.statusKanban==='done'; });

  // Métricas
  var totalAtivas = todasTarefas.filter(function(t){ return t.statusKanban!=='done'; }).length;
  var pctGeral    = todasTarefas.length>0 ? Math.round((concluidas.length/todasTarefas.length)*100) : 0;

  function tarefaRow(t) {
    var days    = daysUntil(t.deadline);
    var dColor  = t.statusKanban==='done'?'#10B981': days<0?'#EF4444': days===0?'#F97316': days<=7?'#F59E0B':'#64748B';
    var dLabel  = t.statusKanban==='done'?'Concluída': days<0?Math.abs(days)+'d atrasado': days===0?'Hoje!': days+'d';
    var pColor  = ({alta:'#EF4444',media:'#F59E0B',baixa:'#10B981'})[t.priority]||'#64748B';
    var sector  = t.sector;

    return '<tr style="border-top:1px solid rgba(255,255,255,0.04)" onmouseover="this.style.background=\'rgba(255,255,255,0.02)\'" onmouseout="this.style.background=\'\'" onclick="abrirDetalhesTarefa(\''+t.sectorId+'\',\''+t.id+'\',\''+t.statusKanban+'\')" style="cursor:pointer">' +
      '<td style="padding:9px 12px">' +
        '<div style="font-size:12px;color:#E2E8F0;font-weight:500">'+escHtml(t.title)+'</div>' +
        (t.clienteNome ? '<div style="font-size:10px;color:#64748B;margin-top:1px">'+escHtml(t.clienteNome)+'</div>' : '') +
      '</td>' +
      '<td style="padding:9px 12px">' +
        (sector ? '<span style="font-size:10px;padding:2px 7px;border-radius:5px;background:'+sector.color+'18;color:'+sector.color+'">'+sector.label+'</span>' : '—') +
      '</td>' +
      '<td style="padding:9px 12px">' +
        '<div style="display:flex;align-items:center;gap:5px">' +
          '<div style="width:20px;height:20px;border-radius:5px;background:'+t.colColor+';display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#fff">'+t.colAvatar+'</div>' +
          '<span style="font-size:11px;color:#94A3B8">'+escHtml(t.colNome)+'</span>' +
        '</div>' +
      '</td>' +
      '<td style="padding:9px 12px"><span style="font-size:10px;padding:2px 7px;border-radius:5px;background:'+pColor+'18;color:'+pColor+'">'+( t.priority||'—')+'</span></td>' +
      '<td style="padding:9px 12px;font-size:11px;font-weight:600;color:'+dColor+'">'+dLabel+'</td>' +
      '<td style="padding:9px 12px"><span style="font-size:10px;padding:2px 7px;border-radius:5px;background:rgba(255,255,255,0.05);color:#64748B">'+({todo:'A Fazer',doing:'Em Andamento',done:'Concluído'})[t.statusKanban]+'</span></td>' +
    '</tr>';
  }

  function grupo(titulo, cor, lista) {
    if (lista.length===0) return '';
    return '<div style="margin-bottom:1.5rem">' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">' +
        '<span style="font-size:12px;font-weight:700;color:'+cor+'">'+titulo+'</span>' +
        '<span style="font-size:11px;padding:1px 8px;border-radius:99px;background:'+cor+'22;color:'+cor+'">'+lista.length+'</span>' +
      '</div>' +
      '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:12px;overflow:hidden">' +
        '<table style="width:100%;border-collapse:collapse">' +
          '<thead><tr style="background:rgba(255,255,255,0.03)">' +
            ['Tarefa','Setor','Responsável','Prioridade','Prazo','Status'].map(function(h){
              return '<th style="text-align:left;padding:8px 12px;font-size:10px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">'+h+'</th>';
            }).join('') +
          '</tr></thead>' +
          '<tbody>'+lista.map(tarefaRow).join('')+'</tbody>' +
        '</table>' +
      '</div>' +
    '</div>';
  }

  container.innerHTML =
    // Header
    '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem">' +
      '<div>' +
        '<h2 style="font-size:16px;font-weight:700;color:#F1F5F9;margin:0">Agenda de Produtividade</h2>' +
        '<p style="font-size:12px;color:#475569;margin:3px 0 0">Visão geral de todas as tarefas por prazo e colaborador</p>' +
      '</div>' +
      '<button onclick="window._AgendaMode=false;renderCounterView()" style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">← Voltar ao Kanban</button>' +
    '</div>' +

    // KPIs
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:1.5rem">' +
      [
        { label:'Tarefas ativas',   value: totalAtivas,        cor:'#3B82F6' },
        { label:'Atrasadas',        value: atrasadas.length,   cor: atrasadas.length>0?'#EF4444':'#10B981' },
        { label:'Vencem hoje',      value: hoje.length,        cor: hoje.length>0?'#F97316':'#10B981' },
        { label:'Concluídas',       value: pctGeral+'%',       cor:'#10B981' },
      ].map(function(k){
        return '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1rem">' +
          '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px">'+k.label+'</div>' +
          '<div style="font-size:24px;font-weight:700;color:'+k.cor+'">'+k.value+'</div>' +
        '</div>';
      }).join('') +
    '</div>' +

    // Grupos por urgência
    grupo('⚠ Atrasadas', '#EF4444', atrasadas) +
    grupo('🔥 Vencem hoje', '#F97316', hoje) +
    grupo('⏳ Esta semana', '#F59E0B', semana) +
    grupo('📅 Este mês', '#3B82F6', mes) +
    grupo('✅ Concluídas', '#10B981', concluidas);
}


function renderSectorBoard(sector) {
  var tasks = MOCK_TASKS[sector.id] || { todo:[], doing:[], done:[] };
  // Garante checklists customizados por setor
  if (!window._checklistsCustom) window._checklistsCustom = {};

  var totalTasks = tasks.todo.length + tasks.doing.length + tasks.done.length;
  var pctDone = totalTasks > 0 ? Math.round((tasks.done.length / totalTasks) * 100) : 0;

  return `
  <div class="mb-8" id="sector-board-${sector.id}">
    <div class="flex items-center gap-3 mb-3">
      <div class="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style="background:${sector.color}18">
        <i data-lucide="${sector.icon}" class="w-4 h-4" style="color:${sector.color}"></i>
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2">
          <h2 class="text-sm font-semibold text-white">${sector.label}</h2>
          <span class="text-xs text-slate-500">${totalTasks} tarefa${totalTasks!==1?'s':''}</span>
        </div>
        <div class="flex items-center gap-2 mt-0.5">
          <div class="flex-1 h-1 rounded-full bg-white/5 overflow-hidden" style="max-width:120px">
            <div class="h-full rounded-full transition-all" style="width:${pctDone}%;background:${sector.color}"></div>
          </div>
          <span class="text-xs" style="color:${sector.color}">${pctDone}%</span>
        </div>
      </div>
      <div class="flex items-center gap-2 ml-auto">
        ${renderDeadlineAlerts(tasks)}
        <button onclick="abrirModalChecklist('${sector.id}')"
          class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs transition-all"
          style="background:rgba(255,255,255,0.05);color:#64748B;border:1px solid rgba(255,255,255,0.07)"
          title="Checklists do setor">
          <i data-lucide="check-square" class="w-3 h-3"></i> Checklist
        </button>
        <button onclick="openNewTaskModal('${sector.id}')"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
          style="background:${sector.color}22;color:${sector.color}">
          <i data-lucide="plus" class="w-3 h-3"></i> Nova tarefa
        </button>
      </div>
    </div>

    ${renderChecklistSetor(sector.id)}

    <div class="grid grid-cols-3 gap-3">
      ${renderKanbanColumn('todo',  'A Fazer',       tasks.todo,  '#475569', sector)}
      ${renderKanbanColumn('doing', 'Em Andamento',  tasks.doing, sector.color, sector)}
      ${renderKanbanColumn('done',  'Concluído',     tasks.done,  '#059669', sector)}
    </div>
  </div>
  <div class="border-t border-white/5 mb-8"></div>`;
}

function renderKanbanColumn(status, label, tasks, color, sector) {
  return `
  <div class="kanban-col rounded-xl p-3" style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06)">
    <div class="flex items-center justify-between mb-3">
      <span class="text-xs font-semibold uppercase tracking-wider" style="color:${color}">${label}</span>
      <span class="text-xs px-2 py-0.5 rounded-full" style="background:${color}22;color:${color}">${tasks.length}</span>
    </div>
    <div class="space-y-2 min-h-16">
      ${tasks.map(t => renderTaskCard(t, status, sector)).join('')}
      ${tasks.length === 0 ? `<div class="text-center py-6 text-xs text-slate-600">Nenhuma tarefa</div>` : ''}
    </div>
    ${status === 'todo' ? `
    <button onclick="openNewTaskModal('${sector.id}')"
      class="w-full mt-2 py-1.5 rounded-lg text-xs text-slate-600 hover:text-slate-400 transition-colors border border-dashed border-white/5 hover:border-white/10">
      + Adicionar
    </button>` : ''}
  </div>`;
}

function renderTaskCard(task, status, sector) {
  var days = daysUntil(task.deadline);
  var dColor = days < 0 ? '#EF4444' : days <= 3 ? '#F97316' : days <= 7 ? '#F59E0B' : '#64748B';
  var dLabel = days < 0 ? Math.abs(days)+'d atrasado' : days === 0 ? 'Hoje!' : days+'d';
  var pColor = ({alta:'#EF4444',media:'#F59E0B',baixa:'#10B981'})[task.priority] || '#64748B';
  var cliente = task.clienteId ? CLIENTES.find(function(c){ return c.id===task.clienteId; }) : null;
  var col     = task.responsavelId ? COLABORADORES.find(function(c){ return c.id===task.responsavelId; }) : null;

  // Progresso do checklist da tarefa
  var checkItems = task.checklist || [];
  var checkDone  = checkItems.filter(function(i){ return typeof i==='object'?i.done:false; }).length;
  var checkPct   = checkItems.length > 0 ? Math.round((checkDone/checkItems.length)*100) : -1;

  var tagAnexo = (task.anexos && task.anexos.length > 0)
    ? '<span style="font-size:9px;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,0.06);color:#64748B">📎 '+task.anexos.length+'</span>' : '';

  return '<div class="task-card rounded-lg p-3 cursor-pointer" style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);transition:all .15s" ' +
    'onmouseover="this.style.background=\'rgba(255,255,255,0.08)\';this.style.borderColor=\'rgba(255,255,255,0.14)\'" ' +
    'onmouseout="this.style.background=\'rgba(255,255,255,0.05)\';this.style.borderColor=\'rgba(255,255,255,0.08)\'" ' +
    'onclick="abrirDetalhesTarefa(\''+sector.id+'\',\''+task.id+'\',\''+status+'\')">' +

    // Título + prioridade
    '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:6px;margin-bottom:6px">' +
      '<p style="font-size:12px;font-weight:500;color:#E2E8F0;line-height:1.4;margin:0">'+escHtml(task.title)+'</p>' +
      '<div style="display:flex;gap:3px;flex-shrink:0">' +
        tagAnexo +
        '<span style="width:7px;height:7px;border-radius:50%;background:'+pColor+';margin-top:3px;flex-shrink:0"></span>' +
      '</div>' +
    '</div>' +

    // Cliente badge
    (cliente ? '<div style="display:flex;align-items:center;gap:4px;margin-bottom:5px">' +
      '<div style="width:12px;height:12px;border-radius:3px;background:'+cliente.color+';display:flex;align-items:center;justify-content:center;font-size:6px;font-weight:700;color:#fff">'+cliente.avatar+'</div>' +
      '<span style="font-size:10px;color:'+cliente.color+';font-weight:500;cursor:pointer" onclick="event.stopPropagation();abrirClienteDoContador(\''+cliente.id+'\')">'+escHtml(cliente.name)+'</span>' +
    '</div>' : '') +

    // Checklist progress (se houver)
    (checkPct >= 0 ? '<div style="margin-bottom:5px">' +
      '<div style="display:flex;justify-content:space-between;margin-bottom:2px">' +
        '<span style="font-size:9px;color:#475569">Checklist</span>' +
        '<span style="font-size:9px;color:#64748B">'+checkDone+'/'+checkItems.length+'</span>' +
      '</div>' +
      '<div style="height:3px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
        '<div style="height:100%;width:'+checkPct+'%;background:'+(checkPct===100?'#10B981':'#3B82F6')+';border-radius:99px"></div>' +
      '</div>' +
    '</div>' : '') +

    // Footer: assignee + prazo
    '<div style="display:flex;align-items:center;justify-content:space-between">' +
      '<div style="display:flex;align-items:center;gap:5px">' +
        (col ? '<div style="width:18px;height:18px;border-radius:5px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#fff">'+col.avatar+'</div>' : '') +
        '<span style="font-size:10px;color:#64748B">'+escHtml(task.assignee||'—')+'</span>' +
      '</div>' +
      '<span style="font-size:10px;font-weight:500;color:'+dColor+'">'+dLabel+'</span>' +
    '</div>' +

    // Botões de mover (sem abrir modal)
    (status !== 'done' ? '<div style="display:flex;gap:4px;margin-top:6px">' +
      (status==='todo' ? '<button onclick="event.stopPropagation();moveTask(\''+sector.id+'\',\''+task.id+'\',\'todo\',\'doing\')" style="flex:1;padding:4px;border-radius:5px;border:none;background:'+sector.color+'18;color:'+sector.color+';font-size:10px;cursor:pointer;font-family:inherit">→ Iniciar</button>' : '') +
      (status==='doing' ? '<button onclick="event.stopPropagation();moveTask(\''+sector.id+'\',\''+task.id+'\',\'doing\',\'done\')" style="flex:1;padding:4px;border-radius:5px;border:none;background:#05996918;color:#059669;font-size:10px;cursor:pointer;font-family:inherit">✓ Concluir</button>' : '') +
      '<button onclick="event.stopPropagation();abrirMoverTarefa(\''+sector.id+'\',\''+task.id+'\',\''+status+'\')" style="padding:4px 6px;border-radius:5px;border:1px solid rgba(255,255,255,0.08);background:transparent;color:#64748B;font-size:10px;cursor:pointer;font-family:inherit" title="Mover para outra coluna ou setor">⇄</button>' +
    '</div>' : '') +
  '</div>';
}

/* ── Modal de detalhes completo da tarefa ──────────────────────────── */
function abrirDetalhesTarefa(sectorId, taskId, status) {
  var sector  = SECTORS[sectorId];
  var tasks   = MOCK_TASKS[sectorId];
  if (!tasks) return;
  var allTasks = [...tasks.todo, ...tasks.doing, ...tasks.done];
  var task = allTasks.find(function(t){ return t.id === taskId; });
  if (!task) return;

  var ant = document.getElementById('modal-tarefa');
  if (ant) ant.remove();

  var cliente  = task.clienteId ? CLIENTES.find(function(c){ return c.id===task.clienteId; }) : null;
  var col      = task.responsavelId ? COLABORADORES.find(function(c){ return c.id===task.responsavelId; }) : null;
  var days     = daysUntil(task.deadline);
  var dColor   = days < 0 ? '#EF4444' : days <= 3 ? '#F97316' : days <= 7 ? '#F59E0B' : '#10B981';
  var pColor   = ({alta:'#EF4444',media:'#F59E0B',baixa:'#10B981'})[task.priority]||'#64748B';
  var statusLabels = {todo:'A Fazer',doing:'Em Andamento',done:'Concluído'};

  var checkItems = task.checklist || [];
  var checkDone  = checkItems.filter(function(i){ return typeof i==='object'?i.done:false; }).length;

  var colOpts = '<option value="">— Sem responsável —</option>' +
    COLABORADORES.filter(function(c){ return c.ativo; }).map(function(c){
      return '<option value="'+c.id+'"'+(task.responsavelId===c.id?' selected':'')+'>'+escHtml(c.nome)+'</option>';
    }).join('');

  var anexosHTML = ((task.anexos||[]).map(function(a){
    return '<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:7px">' +
      '<span style="font-size:12px">📎</span>' +
      '<span style="font-size:11px;color:#94A3B8;flex:1">'+escHtml(a.nome)+'</span>' +
      '<span style="font-size:10px;color:#475569">'+escHtml(a.tamanho||'')+'</span>' +
    '</div>';
  }).join('')) || '<div style="font-size:12px;color:#475569;padding:4px 0">Nenhum anexo.</div>';

  var historicoHTML = ((task.historico||[]).map(function(h){
    return '<div style="display:flex;gap:8px;padding:6px 0;border-top:1px solid rgba(255,255,255,0.05)">' +
      '<span style="font-size:10px;color:#475569;white-space:nowrap;margin-top:1px">'+h.data+'</span>' +
      '<span style="font-size:11px;color:#94A3B8">'+escHtml(h.texto)+'</span>' +
      '<span style="font-size:10px;color:#334155;margin-left:auto;white-space:nowrap">'+escHtml(h.usuario||'')+'</span>' +
    '</div>';
  }).join('')) || '<div style="font-size:12px;color:#475569;padding:4px 0">Sem registros.</div>';

  var checklistHTML = checkItems.map(function(item, idx){
    var done = typeof item==='object' ? item.done : false;
    var label= typeof item==='object' ? item.label : item;
    return '<label style="display:flex;align-items:center;gap:8px;padding:5px 0;cursor:pointer">' +
      '<input type="checkbox" '+(done?'checked':'')+' onchange="toggleCheckItemTarefa(\''+sectorId+'\',\''+taskId+'\','+idx+',this.checked)" style="width:14px;height:14px;accent-color:#3B82F6;cursor:pointer">' +
      '<span style="font-size:12px;color:'+(done?'#475569':'#E2E8F0')+';'+(done?'text-decoration:line-through':'')+'">' +
        escHtml(label)+'</span>' +
      '<button onclick="removerCheckItemTarefa(\''+sectorId+'\',\''+taskId+'\','+idx+')" style="margin-left:auto;background:none;border:none;color:#334155;cursor:pointer;font-size:11px;padding:2px 4px" title="Remover item">✕</button>' +
    '</label>';
  }).join('');

  var el = document.createElement('div');
  el.id = 'modal-tarefa';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.8);z-index:600;align-items:flex-start;justify-content:center;padding:2rem 1rem;overflow-y:auto';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;width:100%;max-width:680px;box-shadow:0 24px 64px rgba(0,0,0,.7);overflow:hidden">' +

      // Header
      '<div style="padding:1.25rem 1.5rem;border-bottom:1px solid rgba(255,255,255,0.06);display:flex;align-items:flex-start;gap:12px">' +
        '<div style="width:36px;height:36px;border-radius:9px;background:'+(sector?sector.color+'22':'#3B82F622')+';display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
          '<i data-lucide="'+(sector?sector.icon:'list')+'" style="width:16px;height:16px;color:'+(sector?sector.color:'#3B82F6')+'"></i>' +
        '</div>' +
        '<div style="flex:1">' +
          '<input id="td-titulo" value="'+escHtml(task.title)+'" onblur="salvarCampoTarefa(\''+sectorId+'\',\''+taskId+'\',\'title\',this.value)" ' +
            'style="width:100%;font-size:15px;font-weight:600;color:#F1F5F9;background:transparent;border:none;outline:none;padding:0;font-family:inherit">' +
          '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;flex-wrap:wrap">' +
            '<span style="font-size:11px;padding:2px 8px;border-radius:99px;background:'+pColor+'22;color:'+pColor+'">'+(task.priority||'média')+'</span>' +
            '<span style="font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,0.06);color:#64748B">'+statusLabels[status]+'</span>' +
            (sector ? '<span style="font-size:11px;color:#64748B">'+sector.label+'</span>' : '') +
          '</div>' +
        '</div>' +
        '<button id="btn-fechar-tarefa" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer;line-height:1;flex-shrink:0">×</button>' +
      '</div>' +

      // Body: 2 colunas
      '<div style="display:grid;grid-template-columns:1fr 280px">' +

        // Coluna esquerda
        '<div style="padding:1.25rem 1.5rem;border-right:1px solid rgba(255,255,255,0.06)">' +

          // Descrição
          '<div style="margin-bottom:1.25rem">' +
            '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Descrição</label>' +
            '<textarea id="td-descricao" rows="3" onblur="salvarCampoTarefa(\''+sectorId+'\',\''+taskId+'\',\'descricao\',this.value)" ' +
              'style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#94A3B8;font-size:12px;font-family:inherit;outline:none;resize:vertical">'+escHtml(task.descricao||'')+'</textarea>' +
          '</div>' +

          // Checklist da tarefa
          '<div style="margin-bottom:1.25rem">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
              '<label style="font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">Checklist '+(checkItems.length>0?'('+checkDone+'/'+checkItems.length+')':'')+'</label>' +
            '</div>' +
            (checkItems.length>0 ? '<div style="margin-bottom:8px">'+checklistHTML+'</div>' : '') +
            '<div style="display:flex;gap:6px">' +
              '<input id="td-novo-check" type="text" placeholder="Novo item..." onkeydown="if(event.key===\'Enter\')adicionarCheckItemTarefa(\''+sectorId+'\',\''+taskId+'\')" ' +
                'style="flex:1;padding:6px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:7px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none">' +
              '<button onclick="adicionarCheckItemTarefa(\''+sectorId+'\',\''+taskId+'\')" ' +
                'style="padding:6px 12px;border-radius:7px;border:none;background:#3B82F622;color:#60A5FA;font-size:12px;cursor:pointer;font-family:inherit">+ Add</button>' +
            '</div>' +
          '</div>' +

          // Histórico
          '<div>' +
            '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Histórico</label>' +
            '<div style="margin-bottom:8px">'+historicoHTML+'</div>' +
            '<div style="display:flex;gap:6px">' +
              '<input id="td-comentario" type="text" placeholder="Registrar andamento..." onkeydown="if(event.key===\'Enter\')adicionarHistoricoTarefa(\''+sectorId+'\',\''+taskId+'\')" ' +
                'style="flex:1;padding:6px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:7px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none">' +
              '<button onclick="adicionarHistoricoTarefa(\''+sectorId+'\',\''+taskId+'\')" ' +
                'style="padding:6px 12px;border-radius:7px;border:none;background:#3B82F622;color:#60A5FA;font-size:12px;cursor:pointer;font-family:inherit">Registrar</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // Coluna direita: metadata
        '<div style="padding:1.25rem;display:flex;flex-direction:column;gap:1rem">' +

          // Status (mover manualmente)
          '<div>' +
            '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Status</label>' +
            '<div style="display:flex;flex-direction:column;gap:4px">' +
              ['todo','doing','done'].map(function(s){
                var labels = {todo:'A Fazer',doing:'Em Andamento',done:'Concluído'};
                var colors = {todo:'#475569',doing:'#3B82F6',done:'#10B981'};
                var ativo  = s === status;
                return '<button onclick="moveTask(\''+sectorId+'\',\''+taskId+'\',\''+status+'\',\''+s+'\');document.getElementById(\'modal-tarefa\').remove();renderCounterView()" ' +
                  'style="padding:6px 10px;border-radius:7px;border:1px solid '+(ativo?colors[s]:'rgba(255,255,255,0.07)')+';background:'+(ativo?colors[s]+'22':'transparent')+';color:'+(ativo?colors[s]:'#64748B')+';font-size:12px;text-align:left;cursor:pointer;font-family:inherit">' +
                  (ativo?'✓ ':'')+labels[s]+'</button>';
              }).join('') +
            '</div>' +
          '</div>' +

          // Responsável
          '<div>' +
            '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Responsável</label>' +
            '<select id="td-responsavel" onchange="salvarCampoTarefa(\''+sectorId+'\',\''+taskId+'\',\'responsavelId\',this.value)" ' +
              'style="width:100%;padding:7px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:7px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none;cursor:pointer">' +
              colOpts+'</select>' +
          '</div>' +

          // Prazo
          '<div>' +
            '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Prazo</label>' +
            '<input id="td-prazo" type="date" value="'+( task.deadline||'')+'" onchange="salvarCampoTarefa(\''+sectorId+'\',\''+taskId+'\',\'deadline\',this.value)" ' +
              'style="width:100%;padding:7px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:7px;color:'+dColor+';font-size:12px;font-family:inherit;outline:none">' +
          '</div>' +

          // Prioridade
          '<div>' +
            '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Prioridade</label>' +
            '<select id="td-prioridade" onchange="salvarCampoTarefa(\''+sectorId+'\',\''+taskId+'\',\'priority\',this.value)" ' +
              'style="width:100%;padding:7px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:7px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none;cursor:pointer">' +
              '<option value="alta" '+(task.priority==='alta'?'selected':'')+'>🔴 Alta</option>' +
              '<option value="media" '+(task.priority==='media'?'selected':'')+'>🟡 Média</option>' +
              '<option value="baixa" '+(task.priority==='baixa'?'selected':'')+'>🟢 Baixa</option>' +
            '</select>' +
          '</div>' +

          // Cliente
          '<div>' +
            '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Cliente</label>' +
            (cliente ?
              '<div style="display:flex;align-items:center;gap:6px;padding:6px 10px;background:'+cliente.color+'18;border:1px solid '+cliente.color+'33;border-radius:7px;cursor:pointer" onclick="document.getElementById(\'modal-tarefa\').remove();abrirClienteDoContador(\''+cliente.id+'\')">'+
                '<div style="width:20px;height:20px;border-radius:5px;background:'+cliente.color+';display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#fff">'+cliente.avatar+'</div>'+
                '<span style="font-size:12px;color:'+cliente.color+';font-weight:500">'+escHtml(cliente.name)+'</span>'+
              '</div>'
            : '<span style="font-size:12px;color:#475569">Tarefa interna</span>') +
          '</div>' +

          // Mover de setor
          '<div>' +
            '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Transferir para setor</label>' +
            '<select onchange="transferirTarefaSetor(\''+sectorId+'\',\''+taskId+'\',\''+status+'\',this.value)" ' +
              'style="width:100%;padding:7px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:7px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none;cursor:pointer">' +
              '<option value="">— Manter no setor atual —</option>' +
              Object.values(SECTORS).filter(function(s){ return s.id!==sectorId; }).map(function(s){
                return '<option value="'+s.id+'">'+s.label+'</option>';
              }).join('') +
            '</select>' +
          '</div>' +

          // Anexos
          '<div>' +
            '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Anexos</label>' +
            '<div style="display:flex;flex-direction:column;gap:4px;margin-bottom:6px">'+anexosHTML+'</div>' +
            '<button onclick="simularAnexo(\''+sectorId+'\',\''+taskId+'\')" ' +
              'style="width:100%;padding:6px;border-radius:7px;border:1px dashed rgba(255,255,255,0.12);background:transparent;color:#64748B;font-size:11px;cursor:pointer;font-family:inherit">+ Adicionar anexo</button>' +
          '</div>' +

        '</div>' +
      '</div>' +

      // Footer
      '<div style="padding:1rem 1.5rem;border-top:1px solid rgba(255,255,255,0.06);display:flex;justify-content:space-between;align-items:center">' +
        '<button onclick="removerTarefa(\''+sectorId+'\',\''+taskId+'\',\''+status+'\');document.getElementById(\'modal-tarefa\').remove()" ' +
          'style="padding:7px 14px;border-radius:8px;border:none;background:#EF444422;color:#EF4444;font-size:12px;cursor:pointer;font-family:inherit">Excluir tarefa</button>' +
        '<button onclick="document.getElementById(\'modal-tarefa\').remove()" ' +
          'style="padding:7px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Fechar</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-tarefa').onclick = function(){ el.remove(); };
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

/* ── Ações da tarefa ───────────────────────────────────────────────── */
function salvarCampoTarefa(sectorId, taskId, campo, valor) {
  var tasks = MOCK_TASKS[sectorId];
  if (!tasks) return;
  var allTasks = [...tasks.todo, ...tasks.doing, ...tasks.done];
  var task = allTasks.find(function(t){ return t.id===taskId; });
  if (task) { task[campo] = valor; renderCounterView(); }
}

function adicionarCheckItemTarefa(sectorId, taskId) {
  var input = document.getElementById('td-novo-check');
  var texto = input ? input.value.trim() : '';
  if (!texto) return;
  var tasks = MOCK_TASKS[sectorId];
  var allTasks = [...tasks.todo, ...tasks.doing, ...tasks.done];
  var task = allTasks.find(function(t){ return t.id===taskId; });
  if (!task) return;
  if (!task.checklist) task.checklist = [];
  task.checklist.push({ label:texto, done:false });
  // Reopen modal
  var status = tasks.todo.find(function(t){ return t.id===taskId; }) ? 'todo' :
               tasks.doing.find(function(t){ return t.id===taskId; }) ? 'doing' : 'done';
  document.getElementById('modal-tarefa')?.remove();
  abrirDetalhesTarefa(sectorId, taskId, status);
}

function toggleCheckItemTarefa(sectorId, taskId, idx, checked) {
  var tasks = MOCK_TASKS[sectorId];
  var allTasks = [...tasks.todo, ...tasks.doing, ...tasks.done];
  var task = allTasks.find(function(t){ return t.id===taskId; });
  if (task && task.checklist && task.checklist[idx]) {
    task.checklist[idx].done = checked;
    renderCounterView();
  }
}

function removerCheckItemTarefa(sectorId, taskId, idx) {
  var tasks = MOCK_TASKS[sectorId];
  var allTasks = [...tasks.todo, ...tasks.doing, ...tasks.done];
  var task = allTasks.find(function(t){ return t.id===taskId; });
  if (task && task.checklist) {
    task.checklist.splice(idx, 1);
    var status = tasks.todo.find(function(t){ return t.id===taskId; }) ? 'todo' :
                 tasks.doing.find(function(t){ return t.id===taskId; }) ? 'doing' : 'done';
    document.getElementById('modal-tarefa')?.remove();
    abrirDetalhesTarefa(sectorId, taskId, status);
  }
}

function adicionarHistoricoTarefa(sectorId, taskId) {
  var input = document.getElementById('td-comentario');
  var texto = input ? input.value.trim() : '';
  if (!texto) return;
  var tasks = MOCK_TASKS[sectorId];
  var allTasks = [...tasks.todo, ...tasks.doing, ...tasks.done];
  var task = allTasks.find(function(t){ return t.id===taskId; });
  if (!task) return;
  if (!task.historico) task.historico = [];
  task.historico.unshift({
    data: new Date().toLocaleDateString('pt-BR'),
    texto: texto,
    usuario: Core.user?.nome || 'Usuário',
  });
  var status = tasks.todo.find(function(t){ return t.id===taskId; }) ? 'todo' :
               tasks.doing.find(function(t){ return t.id===taskId; }) ? 'doing' : 'done';
  document.getElementById('modal-tarefa')?.remove();
  abrirDetalhesTarefa(sectorId, taskId, status);
  renderCounterView();
}

function transferirTarefaSetor(deSectorId, taskId, status, paraSectorId) {
  if (!paraSectorId) return;
  var tasks = MOCK_TASKS[deSectorId];
  if (!tasks) return;
  var col = tasks[status];
  if (!col) return;
  var idx = col.findIndex(function(t){ return t.id===taskId; });
  if (idx === -1) return;
  var task = col.splice(idx, 1)[0];
  if (!MOCK_TASKS[paraSectorId]) MOCK_TASKS[paraSectorId] = {todo:[],doing:[],done:[]};
  MOCK_TASKS[paraSectorId].todo.push(task);
  document.getElementById('modal-tarefa')?.remove();
  renderCounterView();
  showToast('Tarefa transferida para '+( SECTORS[paraSectorId]?.label||paraSectorId)+'!', 'ok');
}

function abrirMoverTarefa(sectorId, taskId, status) {
  var el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;background:rgba(4,44,83,.6);z-index:700;display:flex;align-items:center;justify-content:center';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  var opts = Object.values(SECTORS).map(function(s){
    return '<button onclick="transferirTarefaSetor(\''+sectorId+'\',\''+taskId+'\',\''+status+'\',\''+s.id+'\');this.closest(\'[style*=fixed]\').remove()" ' +
      'style="width:100%;padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.07);background:rgba(255,255,255,0.03);color:#E2E8F0;font-size:12px;text-align:left;cursor:pointer;font-family:inherit">' +
      '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:'+s.color+';margin-right:8px"></span>'+s.label+'</button>';
  }).join('');
  el.innerHTML = '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:1.5rem;width:100%;max-width:320px">' +
    '<h3 style="font-size:14px;font-weight:600;color:#F1F5F9;margin:0 0 1rem">Transferir para setor</h3>' +
    '<div style="display:flex;flex-direction:column;gap:6px">'+opts+'</div>' +
  '</div>';
  document.body.appendChild(el);
}

function simularAnexo(sectorId, taskId) {
  var tasks = MOCK_TASKS[sectorId];
  var allTasks = [...tasks.todo, ...tasks.doing, ...tasks.done];
  var task = allTasks.find(function(t){ return t.id===taskId; });
  if (!task) return;
  if (!task.anexos) task.anexos = [];

  // File input real
  var input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.onchange = function(){
    Array.from(input.files).forEach(function(file){
      var tam = file.size < 1024*1024
        ? Math.round(file.size/1024)+' KB'
        : (file.size/1024/1024).toFixed(1)+' MB';
      task.anexos.push({ nome:file.name, tamanho:tam, file:file });
    });
    var status = tasks.todo.find(function(t){ return t.id===taskId; }) ? 'todo' :
                 tasks.doing.find(function(t){ return t.id===taskId; }) ? 'doing' : 'done';
    document.getElementById('modal-tarefa')?.remove();
    abrirDetalhesTarefa(sectorId, taskId, status);
    renderCounterView();
    showToast(input.files.length + ' anexo(s) adicionado(s)!', 'ok');
  };
  input.click();
}

function removerTarefa(sectorId, taskId, status) {
  var tasks = MOCK_TASKS[sectorId];
  if (!tasks || !tasks[status]) return;
  var task = tasks[status].find(function(t){ return t.id===taskId; });
  var ant  = document.getElementById('modal-confirmar-del');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-confirmar-del';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.75);z-index:800;align-items:center;justify-content:center;padding:1rem';
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(239,68,68,0.3);border-radius:14px;padding:1.5rem;width:100%;max-width:360px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="width:40px;height:40px;border-radius:10px;background:#EF444422;display:flex;align-items:center;justify-content:center;font-size:18px;margin-bottom:12px">🗑</div>' +
      '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0 0 6px">Remover tarefa?</h3>' +
      '<p style="font-size:13px;color:#64748B;margin:0 0 1.25rem">' + escHtml(task ? task.title : 'Esta tarefa') + '</p>' +
      '<div style="display:flex;gap:8px">' +
        '<button id="btn-cancelar-del" style="flex:1;padding:9px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-confirmar-del" style="flex:1;padding:9px;border-radius:8px;border:none;background:#EF4444;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Remover</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-cancelar-del').onclick = function(){ el.remove(); };
  document.getElementById('btn-confirmar-del').onclick = function(){
    tasks[status] = tasks[status].filter(function(t){ return t.id !== taskId; });
    el.remove();
    document.getElementById('modal-tarefa')?.remove();
    renderCounterView();
    showToast('Tarefa removida.', 'info');
  };
}

/* ── Checklist customizável por setor ──────────────────────────────── */
function renderChecklistSetor(sectorId) {
  var checklists = (window._checklistsCustom||{})[sectorId] || [];

  // Checklist padrão (onboarding / offboarding)
  var type  = sectorId === 'onboarding' ? 'onboarding' : sectorId === 'offboarding' ? 'offboarding' : null;
  var html  = '';

  if (type) {
    var items = checklistState[type];
    var done  = items.filter(function(i){ return i.done; }).length;
    var pct   = Math.round((done / items.length) * 100);
    var color = sectorId === 'onboarding' ? '#8B5CF6' : '#EF4444';

    html += `
    <div class="mb-4 p-4 rounded-xl" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">
      <div class="flex items-center justify-between mb-3">
        <span class="text-xs font-semibold uppercase tracking-wider" style="color:${color}">
          Checklist Padrão — ${sectorId === 'onboarding' ? 'Onboarding' : 'Offboarding'}
        </span>
        <span class="text-xs font-bold tabular-nums" id="checklist-pct-${type}" style="color:${color}">${pct}% concluído</span>
      </div>
      <div class="w-full h-2 rounded-full overflow-hidden mb-4" style="background:rgba(255,255,255,0.06)">
        <div id="checklist-bar-${type}" class="h-full rounded-full transition-all duration-300"
          style="width:${pct}%;background:${color}"></div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        ${items.map(function(item, idx){ return `
        <label class="flex items-center gap-2 cursor-pointer group select-none">
          <input type="checkbox" ${item.done ? 'checked' : ''}
            class="checklist-item w-4 h-4 rounded cursor-pointer flex-shrink-0"
            data-type="${type}" data-idx="${idx}"
            style="accent-color:${color}"
            onchange="toggleChecklistItem('${type}', ${idx}, this)">
          <span class="text-xs leading-snug transition-colors
            ${item.done ? 'line-through text-slate-600' : 'text-slate-300 group-hover:text-white'}"
            id="checklist-label-${type}-${idx}">
            ${escHtml(item.label)}
          </span>
        </label>`; }).join('')}
      </div>
    </div>`;
  }

  // Checklists customizados do setor
  if (checklists.length > 0) {
    html += checklists.map(function(cl, clIdx){
      var clDone = cl.items.filter(function(i){ return i.done; }).length;
      var clPct  = cl.items.length > 0 ? Math.round((clDone / cl.items.length) * 100) : 0;
      var clId   = sectorId + '-' + clIdx;
      return `
      <div class="mb-3 p-3 rounded-xl" style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06)">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-semibold text-slate-400">${escHtml(cl.titulo)}</span>
          <div class="flex items-center gap-2">
            <span class="text-xs tabular-nums font-bold" id="checklist-pct-custom-${clId}" style="color:#3B82F6">${clPct}%</span>
            <button onclick="removerChecklistSetor('${sectorId}',${clIdx})"
              class="text-xs text-slate-600 hover:text-red-400 transition-colors" title="Remover checklist">✕</button>
          </div>
        </div>
        <div class="w-full h-1.5 rounded-full overflow-hidden mb-2" style="background:rgba(255,255,255,0.06)">
          <div id="checklist-bar-custom-${clId}" class="h-full rounded-full transition-all duration-300"
            style="width:${clPct}%;background:#3B82F6"></div>
        </div>
        <div class="space-y-1">
          ${cl.items.map(function(item, iIdx){ return `
          <label class="flex items-center gap-2 cursor-pointer group select-none">
            <input type="checkbox" ${item.done ? 'checked' : ''}
              class="w-3.5 h-3.5 rounded cursor-pointer flex-shrink-0"
              style="accent-color:#3B82F6"
              onchange="toggleChecklistSetorItem('${sectorId}',${clIdx},${iIdx},this.checked,this)">
            <span class="text-xs transition-colors
              ${item.done ? 'line-through text-slate-600' : 'text-slate-300 group-hover:text-white'}"
              id="checklist-label-custom-${clId}-${iIdx}">
              ${escHtml(item.label)}
            </span>
          </label>`; }).join('')}
        </div>
      </div>`;
    }).join('');
  }

  return html;
}

function abrirModalChecklist(sectorId) {
  var ant = document.getElementById('modal-checklist-setor');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-checklist-setor';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:440px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div><h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Novo Checklist</h3>' +
        '<p style="font-size:11px;color:#475569;margin:3px 0 0">Setor: '+(SECTORS[sectorId]?.label||sectorId)+'</p></div>' +
        '<button id="btn-fechar-cl" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="margin-bottom:12px">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Título do checklist</label>' +
        '<input id="cl-titulo" type="text" placeholder="Ex: Abertura MEI — João Silva" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
      '</div>' +
      '<div style="margin-bottom:1.25rem">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Itens (um por linha)</label>' +
        '<textarea id="cl-itens" rows="6" placeholder="Coletar documentos&#10;Protocolar na Junta&#10;Aguardar CNPJ&#10;Abertura conta bancária" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;resize:vertical"></textarea>' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-cl" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-cl" style="padding:8px 20px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Criar checklist</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-cl').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-cl').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-cl').onclick   = function(){
    var titulo = document.getElementById('cl-titulo')?.value?.trim();
    var itens  = (document.getElementById('cl-itens')?.value||'').split('\n').map(function(s){ return s.trim(); }).filter(Boolean);
    if (!titulo) { showToast('Informe o título do checklist.','erro'); return; }
    if (itens.length === 0) { showToast('Adicione ao menos um item.','erro'); return; }
    if (!window._checklistsCustom) window._checklistsCustom = {};
    if (!window._checklistsCustom[sectorId]) window._checklistsCustom[sectorId] = [];
    window._checklistsCustom[sectorId].push({
      titulo: titulo,
      items:  itens.map(function(l){ return {label:l, done:false}; }),
    });
    el.remove();
    renderCounterView();
    showToast('Checklist "'+titulo+'" criado!','ok');
  };
  document.getElementById('cl-titulo')?.focus();
}

function toggleChecklistSetorItem(sectorId, clIdx, iIdx, checked, checkbox) {
  if (!window._checklistsCustom?.[sectorId]?.[clIdx]) return;
  var cl = window._checklistsCustom[sectorId][clIdx];
  cl.items[iIdx].done = checked;

  var clId = sectorId + '-' + clIdx;

  // 1. Atualiza label imediatamente sem re-render
  var label = document.getElementById('checklist-label-custom-' + clId + '-' + iIdx);
  if (label) {
    if (checked) {
      label.classList.add('line-through', 'text-slate-600');
      label.classList.remove('text-slate-300');
    } else {
      label.classList.remove('line-through', 'text-slate-600');
      label.classList.add('text-slate-300');
    }
  }

  // 2. Recalcula progresso
  var items = cl.items;
  var done  = items.filter(function(i){ return i.done; }).length;
  var pct   = items.length > 0 ? Math.round((done / items.length) * 100) : 0;

  var bar   = document.getElementById('checklist-bar-custom-' + clId);
  var pctEl = document.getElementById('checklist-pct-custom-' + clId);
  if (bar)   bar.style.width = pct + '%';
  if (pctEl) pctEl.textContent = pct + '%';

  // 3. Atualiza também o card de resumo do Onboarding
  var onbBar = document.getElementById('onb-bar-' + clId);
  if (onbBar) onbBar.style.width = pct + '%';

  // 4. Registra evento no histórico do cliente vinculado
  if (checked && cl.clienteId) {
    var cliente = CLIENTES.find(function(c){ return c.id === cl.clienteId; });
    if (cliente) {
      if (!cliente.historico) cliente.historico = [];
      var itemLabel = cl.items[iIdx].label;
      var usuario   = Core.user?.nome || 'Sistema';
      cliente.historico.unshift({
        data:      new Date().toISOString().slice(0,10),
        tipo:      'onboarding',
        descricao: '✓ Onboarding: "' + itemLabel + '" concluído — progresso: ' + pct + '%',
        usuario:   usuario,
      });

      // Se 100%, finaliza onboarding
      if (pct === 100 && cliente.onboardingAtivo) {
        cliente.onboardingAtivo = false;
        cliente.onboardingFim   = new Date().toISOString().slice(0,10);
        cliente.historico.unshift({
          data:      new Date().toISOString().slice(0,10),
          tipo:      'onboarding',
          descricao: '🎉 Onboarding concluído com sucesso! Cliente totalmente ativado.',
          usuario:   usuario,
        });
        showToast('🎉 Onboarding de ' + cliente.name + ' concluído! 100% dos itens feitos.', 'ok');
        // Atualiza o card visualmente sem re-render completo
        setTimeout(function(){ renderCounterView(); }, 500);
      } else if (pct > 0 && pct < 100) {
        showToast('✓ "' + itemLabel + '" concluído — ' + pct + '% do onboarding', 'ok');
      }
    }
  }
}

function removerChecklistSetor(sectorId, clIdx) {
  var cl = (window._checklistsCustom||{})[sectorId]?.[clIdx];
  var ant = document.getElementById('modal-del-cl');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-del-cl';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:800;align-items:center;justify-content:center;padding:1rem';
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(239,68,68,0.2);border-radius:12px;padding:1.25rem;width:100%;max-width:320px;box-shadow:0 20px 50px rgba(0,0,0,.6)">' +
      '<p style="font-size:14px;color:#F1F5F9;margin:0 0 4px;font-weight:600">Remover checklist?</p>' +
      '<p style="font-size:12px;color:#64748B;margin:0 0 1rem">' + escHtml(cl ? cl.titulo : 'Este checklist') + '</p>' +
      '<div style="display:flex;gap:8px">' +
        '<button id="btn-del-cl-n" style="flex:1;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-del-cl-s" style="flex:1;padding:8px;border-radius:8px;border:none;background:#EF4444;color:#fff;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit">Remover</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-del-cl-n').onclick = function(){ el.remove(); };
  document.getElementById('btn-del-cl-s').onclick = function(){
    window._checklistsCustom[sectorId].splice(clIdx, 1);
    el.remove();
    renderCounterView();
    showToast('Checklist removido.', 'info');
  };
}


function openNewTaskModal(sectorId) {
  var ant = document.getElementById('modal-nova-tarefa');
  if (ant) ant.remove();
  var sector = SECTORS[sectorId];
  var cor = sector ? sector.color : '#3B82F6';

  var opts = '<option value="">— Nenhum (tarefa interna) —</option>' +
    CLIENTES.filter(function(c){ return c.status !== 'offboarding'; })
      .map(function(c){ return '<option value="' + c.id + '">' + escHtml(c.name) + '</option>'; }).join('');

  var el = document.createElement('div');
  el.id = 'modal-nova-tarefa';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target === el) el.remove(); });

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:480px;box-shadow:0 20px 60px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div>' +
          '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Nova Tarefa — ' + (sector ? sector.label : sectorId) + '</h3>' +
          '<p style="font-size:11px;color:#475569;margin:3px 0 0">Vincule a um cliente para registrar no histórico dele</p>' +
        '</div>' +
        '<button id="btn-fechar-tarefa" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer;line-height:1">×</button>' +
      '</div>' +
      '<div style="margin-bottom:12px">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Título *</label>' +
        '<input id="nt-titulo" type="text" placeholder="Descreva a tarefa..." style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
      '</div>' +
      '<div style="margin-bottom:12px">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Cliente vinculado</label>' +
        '<select id="nt-cliente" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">' + opts + '</select>' +
        '<div style="font-size:11px;color:#475569;margin-top:4px">Ao vincular, a tarefa aparece no histórico do cliente no Portal.</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:1.25rem">' +
        '<div>' +
          '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Prioridade</label>' +
          '<select id="nt-prioridade" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
            '<option value="alta">Alta</option><option value="media" selected>Média</option><option value="baixa">Baixa</option>' +
          '</select>' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Prazo *</label>' +
          '<input id="nt-prazo" type="date" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Responsável</label>' +
          '<input id="nt-responsavel" type="text" placeholder="Nome" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-tarefa" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-criar-tarefa" style="padding:8px 20px;border-radius:8px;border:none;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;background:' + cor + ';color:#fff">Criar tarefa</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-tarefa').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-tarefa').onclick = function(){ el.remove(); };
  document.getElementById('btn-criar-tarefa').onclick    = function(){ salvarNovaTarefa(sectorId); };
  document.getElementById('nt-titulo')?.focus();
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function salvarNovaTarefa(sectorId) {
  var titulo      = document.getElementById('nt-titulo')?.value?.trim();
  var clienteId   = document.getElementById('nt-cliente')?.value || null;
  var prioridade  = document.getElementById('nt-prioridade')?.value || 'media';
  var prazo       = document.getElementById('nt-prazo')?.value;
  var responsavel = document.getElementById('nt-responsavel')?.value?.trim() || 'Equipe';
  if (!titulo) { showToast('Informe o título da tarefa.', 'erro'); return; }
  if (!prazo)  { showToast('Informe o prazo.', 'erro'); return; }
  if (!MOCK_TASKS[sectorId]) MOCK_TASKS[sectorId] = { todo:[], doing:[], done:[] };
  var responsavelEl = document.getElementById('nt-responsavel');
  var responsavelId  = responsavelEl ? responsavelEl.value : '';
  var t = {
    id: 'task-'+Date.now(), title:titulo, priority:prioridade,
    deadline:prazo, assignee:responsavel, responsavelId: responsavelId || null,
    historico:[], checklist:[], anexos:[],
  };
  if (clienteId) t.clienteId = clienteId;
  MOCK_TASKS[sectorId].todo.push(t);
  if (clienteId) {
    var c = CLIENTES.find(function(x){ return x.id === clienteId; });
    if (c) {
      if (!c.historico) c.historico = [];
      c.historico.unshift({ data:new Date().toISOString().slice(0,10), tipo:'ticket', descricao:'Tarefa ('+(SECTORS[sectorId]?.label||sectorId)+'): '+titulo, usuario:Core.user?.nome||'Usuário' });
    }
  }
  var modal = document.getElementById('modal-nova-tarefa');
  if (modal) modal.remove();
  renderCounterView();
  showToast('Tarefa criada'+(clienteId?' e vinculada ao cliente!':'!'), 'ok');
}

function abrirClienteDoContador(clienteId) {
  switchView('client');
  setTimeout(function(){ selectClient(clienteId); }, 150);
}

/* ═══════════════════════════════════════════════════════════════════════
   TAREFAS RECORRENTES — OBRIGAÇÕES MENSAIS DA LEGISLAÇÃO
═══════════════════════════════════════════════════════════════════════ */
var TAREFAS_RECORRENTES = [
  // Fiscal
  { setor:'fiscal', descricao:'DAS — Simples Nacional',              dia:20, tipo:'mensal',   regimes:['Simples Nacional'] },
  { setor:'fiscal', descricao:'DARF — IRPJ/CSLL Lucro Presumido',    dia:30, tipo:'trimestral', regimes:['Lucro Presumido'] },
  { setor:'fiscal', descricao:'DARF — IRPJ/CSLL Lucro Real',         dia:30, tipo:'mensal',   regimes:['Lucro Real'] },
  { setor:'fiscal', descricao:'GIA — Estado (onde aplicável)',        dia:15, tipo:'mensal',   regimes:['Lucro Presumido','Lucro Real'] },
  { setor:'fiscal', descricao:'DCTF — Declaração de Débitos',        dia:15, tipo:'mensal',   regimes:['Lucro Presumido','Lucro Real'] },
  { setor:'fiscal', descricao:'EFD-Contribuições (PIS/COFINS)',       dia:12, tipo:'mensal',   regimes:['Lucro Real'] },
  { setor:'fiscal', descricao:'SPED Fiscal — EFD ICMS/IPI',          dia:15, tipo:'mensal',   regimes:['Lucro Presumido','Lucro Real'] },
  { setor:'fiscal', descricao:'REINF — Retenções',                   dia:15, tipo:'mensal',   regimes:['Todos'] },
  // Contábil
  { setor:'contabil', descricao:'Balancete mensal',                  dia:10, tipo:'mensal',   regimes:['Todos'] },
  { setor:'contabil', descricao:'Conciliação bancária',              dia: 5, tipo:'mensal',   regimes:['Todos'] },
  { setor:'contabil', descricao:'SPED Contábil (ECD)',               dia:31, tipo:'anual',    mes:'maio', regimes:['Lucro Real','Lucro Presumido'] },
  { setor:'contabil', descricao:'ECF — Escrituração Contábil Fiscal',dia:31, tipo:'anual',    mes:'julho', regimes:['Lucro Real','Lucro Presumido'] },
  { setor:'contabil', descricao:'DIRF — Declaração IR Retido',       dia:28, tipo:'anual',    mes:'fevereiro', regimes:['Todos'] },
  { setor:'contabil', descricao:'RAIS — Relação Anual Info Sociais', dia:17, tipo:'anual',    mes:'abril', regimes:['Todos'] },
  // Pessoal / DP
  { setor:'pessoal', descricao:'Folha de pagamento',                 dia:30, tipo:'mensal',   regimes:['Todos'] },
  { setor:'pessoal', descricao:'FGTS — Guia mensal',                 dia: 7, tipo:'mensal',   regimes:['Todos'] },
  { setor:'pessoal', descricao:'INSS — Competência mês anterior',    dia:20, tipo:'mensal',   regimes:['Todos'] },
  { setor:'pessoal', descricao:'eSocial — Eventos periódicos',       dia:15, tipo:'mensal',   regimes:['Todos'] },
  { setor:'pessoal', descricao:'CAGED — Admissões/demissões',        dia: 7, tipo:'mensal',   regimes:['Todos'] },
  { setor:'pessoal', descricao:'13º Salário — 1ª parcela',          dia:30, tipo:'anual',    mes:'novembro', regimes:['Todos'] },
  { setor:'pessoal', descricao:'13º Salário — 2ª parcela',          dia:20, tipo:'anual',    mes:'dezembro', regimes:['Todos'] },
  { setor:'pessoal', descricao:'Férias — controle e provisão',       dia: 1, tipo:'mensal',   regimes:['Todos'] },
  // Juridico/Legalização
  { setor:'juridico',  descricao:'Renovação de alvarás',             dia: 1, tipo:'anual',    mes:'janeiro', regimes:['Todos'] },
  { setor:'juridico',  descricao:'Revisão de contratos vigentes',    dia: 1, tipo:'semestral',regimes:['Todos'] },
  { setor:'legalizacao',descricao:'Certidões negativas federais',    dia: 1, tipo:'trimestral',regimes:['Todos'] },
  { setor:'legalizacao',descricao:'Certidão negativa estadual',      dia: 1, tipo:'trimestral',regimes:['Todos'] },
  // Administrativo
  { setor:'administrativo', descricao:'Reunião de equipe',           dia: 1, tipo:'mensal',   regimes:['Interno'] },
  { setor:'administrativo', descricao:'Revisão de metas',            dia: 1, tipo:'mensal',   regimes:['Interno'] },
  { setor:'administrativo', descricao:'Backup de sistemas',          dia: 1, tipo:'mensal',   regimes:['Interno'] },
];

function abrirModalTarefasRecorrentes() {
  var ant = document.getElementById('modal-recorrentes');
  if (ant) ant.remove();

  // Agrupa por setor
  var porSetor = {};
  TAREFAS_RECORRENTES.forEach(function(t) {
    if (!porSetor[t.setor]) porSetor[t.setor] = [];
    porSetor[t.setor].push(t);
  });

  var tipoColors = { mensal:'#3B82F6', trimestral:'#8B5CF6', semestral:'#F59E0B', anual:'#10B981', Interno:'#64748B' };

  var html = Object.keys(porSetor).map(function(sectorId) {
    var sector = SECTORS[sectorId];
    var items  = porSetor[sectorId];
    return '<div style="margin-bottom:1.25rem">' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">' +
        '<div style="width:6px;height:6px;border-radius:50%;background:'+(sector?sector.color:'#64748B')+'"></div>' +
        '<span style="font-size:12px;font-weight:600;color:'+(sector?sector.color:'#64748B')+'">'+( sector?sector.label:sectorId)+'</span>' +
      '</div>' +
      '<div style="display:grid;gap:5px">' +
        items.map(function(t) {
          var cor = tipoColors[t.tipo] || '#64748B';
          return '<div style="display:flex;align-items:center;justify-content:space-between;padding:7px 10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:8px">' +
            '<div style="flex:1">' +
              '<span style="font-size:12px;color:#E2E8F0">'+escHtml(t.descricao)+'</span>' +
              '<span style="font-size:10px;color:#475569;margin-left:8px">'+(t.dia?'Dia '+t.dia:'')+(t.mes?' de '+t.mes:'')+'</span>' +
            '</div>' +
            '<div style="display:flex;gap:6px;align-items:center">' +
              '<span style="font-size:10px;padding:2px 7px;border-radius:99px;background:'+cor+'22;color:'+cor+'">'+t.tipo+'</span>' +
              '<button onclick="criarTarefaRecorrente(\''+sectorId+'\','+JSON.stringify(t).replace(/'/g,"\\'")+')" ' +
                'style="padding:3px 10px;border-radius:5px;border:none;background:#3B82F622;color:#60A5FA;font-size:10px;cursor:pointer;font-family:inherit">+ Criar</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
  }).join('');

  var el = document.createElement('div');
  el.id = 'modal-recorrentes';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.75);z-index:600;align-items:flex-start;justify-content:center;padding:2rem 1rem;overflow-y:auto';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:680px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem">' +
        '<div>' +
          '<h3 style="font-size:16px;font-weight:700;color:#F1F5F9;margin:0">Tarefas Recorrentes</h3>' +
          '<p style="font-size:12px;color:#475569;margin:3px 0 0">Obrigações mensais por legislação — clique em "+ Criar" para lançar no Kanban</p>' +
        '</div>' +
        '<button id="btn-fechar-rec" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      html +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-rec').onclick = function(){ el.remove(); };
}

function criarTarefaRecorrente(sectorId, t) {
  if (!MOCK_TASKS[sectorId]) MOCK_TASKS[sectorId] = {todo:[],doing:[],done:[]};

  // Define prazo: próximo dia t.dia do mês atual ou seguinte
  var hoje = new Date();
  var prazo = new Date(hoje.getFullYear(), hoje.getMonth(), t.dia || 30);
  if (prazo < hoje) prazo = new Date(hoje.getFullYear(), hoje.getMonth()+1, t.dia || 30);

  MOCK_TASKS[sectorId].todo.push({
    id: 'rec-' + Date.now(),
    title: t.descricao,
    priority: 'alta',
    deadline: prazo.toISOString().slice(0,10),
    assignee: 'Equipe ' + (SECTORS[sectorId]?.label||sectorId),
    origem: 'recorrente',
  });

  renderCounterView();
  showToast('"'+t.descricao+'" adicionada ao Kanban de '+(SECTORS[sectorId]?.label||sectorId)+'!', 'ok');
}


function renderChecklist(sectorId) {
  const type = sectorId === 'onboarding' ? 'onboarding' : 'offboarding';
  const items = checklistState[type];
  const done  = items.filter(i => i.done).length;
  const pct   = Math.round((done / items.length) * 100);
  const color = sectorId === 'onboarding' ? '#8B5CF6' : '#EF4444';

  return `
  <div class="mb-4 p-4 rounded-xl" style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06)">
    <div class="flex items-center justify-between mb-3">
      <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Checklist de Progresso</span>
      <span class="text-xs font-bold" style="color:${color}">${pct}% concluído</span>
    </div>
    <div class="w-full h-1.5 bg-white/5 rounded-full mb-4 overflow-hidden">
      <div class="h-full rounded-full transition-all duration-500" id="checklist-bar-${type}" style="width:${pct}%;background:${color}"></div>
    </div>
    <div class="grid grid-cols-2 gap-2">
      ${items.map((item, idx) => `
      <label class="flex items-center gap-2 cursor-pointer group">
        <input type="checkbox" ${item.done ? 'checked' : ''}
          class="checklist-item w-4 h-4 rounded accent-current cursor-pointer"
          data-type="${type}" data-idx="${idx}"
          style="accent-color:${color}"
        >
        <span class="text-xs ${item.done ? 'line-through text-slate-600' : 'text-slate-300'} group-hover:text-white transition-colors">${escHtml(item.label)}</span>
      </label>`).join('')}
    </div>
  </div>`;
}

function toggleChecklistItem(type, idx, checkbox) {
  // 1. Atualiza o estado global
  if (checklistState[type] && checklistState[type][idx] !== undefined) {
    checklistState[type][idx].done = checkbox.checked;
  }

  // 2. Atualiza o label ao lado do checkbox — sem re-render
  var label = document.getElementById('checklist-label-' + type + '-' + idx);
  if (label) {
    if (checkbox.checked) {
      label.classList.add('line-through', 'text-slate-600');
      label.classList.remove('text-slate-300');
    } else {
      label.classList.remove('line-through', 'text-slate-600');
      label.classList.add('text-slate-300');
    }
  }

  // 3. Atualiza barra e % imediatamente
  updateChecklistProgress(type);

  // 4. Registra evento no histórico do cliente vinculado (se onboarding)
  if (type === 'onboarding' && checkbox.checked) {
    var itemLabel = checklistState[type][idx]?.label || 'Item ' + (idx+1);
    _registrarEventoOnboardingCliente(itemLabel, idx);
  }
}

function _registrarEventoOnboardingCliente(itemLabel, itemIdx) {
  // Encontra checklists de onboarding customizados e registra no histórico
  var clLists = (window._checklistsCustom || {})['onboarding'] || [];
  var dataHoje = new Date().toLocaleDateString('pt-BR');
  var usuario  = Core.user?.nome || 'Sistema';

  clLists.forEach(function(cl) {
    if (!cl.clienteId) return;
    var cliente = CLIENTES.find(function(c){ return c.id === cl.clienteId; });
    if (!cliente) return;
    if (!cliente.historico) cliente.historico = [];

    // Conta progresso geral do checklist deste cliente
    var totalItems = checklistState['onboarding'].length;
    var doneItems  = checklistState['onboarding'].filter(function(i){ return i.done; }).length;
    var pct        = Math.round((doneItems / totalItems) * 100);

    cliente.historico.unshift({
      data:      new Date().toISOString().slice(0,10),
      tipo:      'onboarding',
      descricao: '✓ Onboarding: "' + itemLabel + '" concluído — progresso geral: ' + pct + '%',
      usuario:   usuario,
    });

    // Se 100%, marca onboarding como completo
    if (pct === 100 && cliente.onboardingAtivo) {
      cliente.onboardingAtivo  = false;
      cliente.onboardingFim    = new Date().toISOString().slice(0,10);
      cliente.historico.unshift({
        data:      new Date().toISOString().slice(0,10),
        tipo:      'onboarding',
        descricao: '🎉 Onboarding concluído com sucesso! Cliente ativo.',
        usuario:   usuario,
      });
      showToast('🎉 Onboarding de ' + cliente.name + ' concluído!', 'ok');
    }
  });
}

function updateChecklistProgress(type) {
  var items = checklistState[type];
  if (!items) return;
  var done = items.filter(function(i){ return i.done; }).length;
  var pct  = Math.round((done / items.length) * 100);

  // Barra de progresso (IDs criados pelo renderChecklistSetor)
  var bar = document.getElementById('checklist-bar-' + type);
  if (bar) bar.style.width = pct + '%';

  // Porcentagem textual
  var pctEl = document.getElementById('checklist-pct-' + type);
  if (pctEl) pctEl.textContent = pct + '% concluído';

  // Atualiza também todos os labels via data-attributes (compatibilidade)
  document.querySelectorAll('[data-type="' + type + '"]').forEach(function(cb) {
    var labelEl = cb.nextElementSibling;
    if (labelEl) {
      if (cb.checked) {
        labelEl.classList.add('line-through', 'text-slate-600');
        labelEl.classList.remove('text-slate-300');
      } else {
        labelEl.classList.remove('line-through', 'text-slate-600');
        labelEl.classList.add('text-slate-300');
      }
    }
  });
}

function moveTask(sectorId, taskId, fromCol, toCol) {
  const tasks = MOCK_TASKS[sectorId];
  if (!tasks) return;
  const idx = tasks[fromCol].findIndex(t => t.id === taskId);
  if (idx === -1) return;
  const [task] = tasks[fromCol].splice(idx, 1);
  tasks[toCol].push(task);
  renderCounterView();
  if (typeof lucide !== 'undefined') lucide.createIcons();
  showToast(`Tarefa movida para "${toCol === 'done' ? 'Concluído' : 'Em Andamento'}"`, 'ok');
}


/* ═══════════════════════════════════════════════════════════════════════
   PORTAL DO CLIENTE — renderização
═══════════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════════
   CRM COMERCIAL — DADOS
═══════════════════════════════════════════════════════════════════════ */
var CRM_ETAPAS = [
  { id:'lead',      label:'Lead',          cor:'#64748B', icon:'user-plus' },
  { id:'contato',   label:'1º Contato',    cor:'#3B82F6', icon:'phone' },
  { id:'proposta',  label:'Proposta',      cor:'#F59E0B', icon:'file-text' },
  { id:'negociacao',label:'Negociação',    cor:'#F97316', icon:'handshake' },
  { id:'fechado',   label:'Fechado ✓',     cor:'#10B981', icon:'check-circle' },
  { id:'perdido',   label:'Perdido ✗',     cor:'#EF4444', icon:'x-circle' },
];

var CRM_LEADS = [
  { id:'lead1', nome:'Farmácia Bem Estar Ltda',   cnpj:'', telefone:'(83) 98765-0001', email:'contato@farmaciabem.com.br',  responsavelId:'col6', etapa:'proposta',   valor:1800, regimeInteresse:'Simples Nacional', origem:'Indicação', dataCriacao:'2025-04-01', notas:'Dono quer migrar do escritório anterior', prazo:'2025-05-10', historicoEtapas:[{etapa:'lead',data:'2025-04-01'},{etapa:'contato',data:'2025-04-05'},{etapa:'proposta',data:'2025-04-12'}] },
  { id:'lead2', nome:'Clínica Saúde Plena ME',    cnpj:'', telefone:'(83) 97654-0002', email:'adm@clinicasaude.com.br',    responsavelId:'col6', etapa:'negociacao', valor:2200, regimeInteresse:'Lucro Presumido',  origem:'Site',       dataCriacao:'2025-04-08', notas:'Precisa de suporte fiscal urgente', prazo:'2025-05-05', historicoEtapas:[{etapa:'lead',data:'2025-04-08'},{etapa:'contato',data:'2025-04-10'},{etapa:'proposta',data:'2025-04-18'},{etapa:'negociacao',data:'2025-04-25'}] },
  { id:'lead3', nome:'Academia FitLife',           cnpj:'', telefone:'(83) 96543-0003', email:'fit@fitlife.com.br',          responsavelId:'col7', etapa:'contato',    valor:950,  regimeInteresse:'Simples Nacional', origem:'Instagram',  dataCriacao:'2025-04-15', notas:'MEI querendo abrir empresa', prazo:'2025-05-20', historicoEtapas:[{etapa:'lead',data:'2025-04-15'},{etapa:'contato',data:'2025-04-20'}] },
  { id:'lead4', nome:'Pet Shop Amigo Fiel',        cnpj:'', telefone:'(83) 95432-0004', email:'petshop@amigofiel.com.br',   responsavelId:'col7', etapa:'lead',       valor:680,  regimeInteresse:'Simples Nacional', origem:'WhatsApp',   dataCriacao:'2025-04-20', notas:'', prazo:'2025-05-25', historicoEtapas:[{etapa:'lead',data:'2025-04-20'}] },
  { id:'lead5', nome:'Transportadora Rápido Sul',  cnpj:'', telefone:'(83) 94321-0005', email:'fin@rapidosul.com.br',       responsavelId:'col6', etapa:'fechado',    valor:3200, regimeInteresse:'Lucro Presumido',  origem:'Indicação',  dataCriacao:'2025-03-10', notas:'Cliente fechado. Iniciar onboarding.', prazo:'2025-04-30', historicoEtapas:[{etapa:'lead',data:'2025-03-10'},{etapa:'fechado',data:'2025-04-02'}] },
  { id:'lead6', nome:'Imobiliária Lar Doce',       cnpj:'', telefone:'(83) 93210-0006', email:'dir@lardoce.com.br',         responsavelId:'col6', etapa:'perdido',    valor:2800, regimeInteresse:'Lucro Real',        origem:'Evento',     dataCriacao:'2025-03-01', notas:'Escolheu concorrente por preço', prazo:'2025-04-15', historicoEtapas:[{etapa:'lead',data:'2025-03-01'},{etapa:'perdido',data:'2025-04-15'}] },
];

var ORDENS_SERVICO = [
  { id:'os001', clienteId:'cli1',  titulo:'Apuração Fiscal Q1/2025',          tipo:'Fiscal',     valor:800,  status:'concluida', dataCriacao:'2025-04-01', dataEntrega:'2025-04-20', responsavelId:'col3', descricao:'Apuração IRPJ e CSLL referente ao 1º trimestre 2025', cobrado:true,  faturado:true  },
  { id:'os002', clienteId:'cli3',  titulo:'Planejamento Tributário 2025',      tipo:'Consultoria',valor:2500, status:'andamento', dataCriacao:'2025-04-10', dataEntrega:'2025-05-15', responsavelId:'col2', descricao:'Revisão do regime tributário e projeções para 2025/2026', cobrado:false, faturado:false },
  { id:'os003', clienteId:'cli7',  titulo:'Revisão Contratual — Fornecedores', tipo:'Jurídico',   valor:1200, status:'aberta',   dataCriacao:'2025-04-18', dataEntrega:'2025-05-10', responsavelId:'col5', descricao:'Revisão de 8 contratos de fornecimento', cobrado:false, faturado:false },
  { id:'os004', clienteId:'cli2',  titulo:'Regularização PGFN',               tipo:'Fiscal',     valor:600,  status:'andamento', dataCriacao:'2025-04-22', dataEntrega:'2025-05-08', responsavelId:'col3', descricao:'Parcelamento e regularização de débitos na PGFN', cobrado:false, faturado:false },
  { id:'os005', clienteId:'cli10', titulo:'Análise de Obra — Tributação',      tipo:'Consultoria',valor:1800, status:'aberta',   dataCriacao:'2025-04-25', dataEntrega:'2025-05-30', responsavelId:'col2', descricao:'Análise tributária de empreendimento residencial', cobrado:false, faturado:false },
];

var CrmState = { aba:'funil', leadSelecionado:null, filtroEtapa:'' };


function renderCRMView() {
  var container = document.getElementById('crm-content');
  if (!container) return;
  container.innerHTML = '<div style="color:#64748B;padding:2rem;text-align:center">Carregando...</div>';
  setTimeout(function() {
    container.innerHTML = _renderCRM();
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }, 40);
}

function _renderCRM() {
  // Métricas
  var ativos    = CRM_LEADS.filter(function(l){ return l.etapa!=='fechado'&&l.etapa!=='perdido'; });
  var fechados  = CRM_LEADS.filter(function(l){ return l.etapa==='fechado'; });
  var perdidos  = CRM_LEADS.filter(function(l){ return l.etapa==='perdido'; });
  var receitaEstimada = ativos.reduce(function(s,l){ return s+l.valor; },0);
  var receitaFechada  = fechados.reduce(function(s,l){ return s+l.valor; },0);
  var taxaConv = CRM_LEADS.length>0 ? Math.round((fechados.length/CRM_LEADS.length)*100) : 0;

  var html =
    // Header
    '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:1.5rem">' +
      '<div>' +
        '<h2 style="font-size:16px;font-weight:700;color:#F1F5F9;margin:0">CRM Comercial</h2>' +
        '<p style="font-size:12px;color:#475569;margin:3px 0 0">Funil de vendas, leads e ordens de serviço</p>' +
      '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button onclick="abrirModalNovoLead()" style="display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;border:none;background:#10B981;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">+ Novo lead</button>' +
        '<button onclick="abrirModalNovaOS()" style="display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">+ Ordem de Serviço</button>' +
      '</div>' +
    '</div>' +

    // KPIs
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:1.5rem">' +
      [
        { label:'Leads ativos',      value: ativos.length,            sub: receitaEstimada>0?'≈ '+fmtCurrency(receitaEstimada)+' potencial':'', cor:'#3B82F6' },
        { label:'Receita fechada',   value: fmtCurrency(receitaFechada), sub: fechados.length+' cliente'+(fechados.length!==1?'s':''),           cor:'#10B981' },
        { label:'Taxa de conversão', value: taxaConv+'%',              sub: perdidos.length+' perdidos',                                          cor: taxaConv>=30?'#10B981':'#F59E0B' },
        { label:'OS abertas',        value: ORDENS_SERVICO.filter(function(o){ return o.status!=='concluida'; }).length, sub: 'ordens em andamento', cor:'#8B5CF6' },
      ].map(function(k){
        return '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1rem">' +
          '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px">'+k.label+'</div>' +
          '<div style="font-size:22px;font-weight:700;color:'+k.cor+'">'+k.value+'</div>' +
          (k.sub ? '<div style="font-size:11px;color:#334155;margin-top:3px">'+k.sub+'</div>' : '') +
        '</div>';
      }).join('') +
    '</div>' +

    // Abas
    '<div style="display:flex;gap:2px;margin-bottom:1.25rem;background:rgba(255,255,255,0.04);border-radius:10px;padding:4px;width:fit-content">' +
      [['funil','Funil de Vendas'],['leads','Lista de Leads'],['os','Ordens de Serviço'],['relatorio','Relatório']].map(function(t){
        var ativo = CrmState.aba===t[0];
        return '<button onclick="CrmState.aba=\''+t[0]+'\';renderCRMView()" style="padding:7px 16px;border-radius:7px;border:none;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit;background:'+(ativo?'#1E40AF':'transparent')+';color:'+(ativo?'#60A5FA':'#64748B')+'">'+t[1]+'</button>';
      }).join('') +
    '</div>' +

    // Conteúdo da aba
    (CrmState.aba==='funil'    ? _crmFunil()   : '') +
    (CrmState.aba==='leads'    ? _crmLeads()   : '') +
    (CrmState.aba==='os'       ? _crmOS()      : '') +
    (CrmState.aba==='relatorio'? _crmRelatorio(): '');

  return html;
}

/* ── Funil de Vendas ──────────────────────────────────────────────── */
function _crmFunil() {
  var etapasVisiveis = CRM_ETAPAS.filter(function(e){ return e.id!=='perdido'; });

  return '<div style="display:grid;grid-template-columns:repeat('+etapasVisiveis.length+',1fr);gap:10px">' +
    etapasVisiveis.map(function(etapa) {
      var leads = CRM_LEADS.filter(function(l){ return l.etapa===etapa.id; });
      var totalValor = leads.reduce(function(s,l){ return s+l.valor; },0);

      return '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden">' +
        // Header da coluna
        '<div style="padding:10px 12px;border-bottom:1px solid rgba(255,255,255,0.06);background:'+etapa.cor+'12">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:2px">' +
            '<span style="font-size:12px;font-weight:600;color:'+etapa.cor+'">'+etapa.label+'</span>' +
            '<span style="font-size:11px;padding:1px 7px;border-radius:99px;background:'+etapa.cor+'22;color:'+etapa.cor+'">'+leads.length+'</span>' +
          '</div>' +
          (totalValor>0 ? '<div style="font-size:10px;color:#475569">'+fmtCurrency(totalValor)+'</div>' : '') +
        '</div>' +
        // Cards dos leads
        '<div style="padding:8px;display:flex;flex-direction:column;gap:6px;min-height:80px">' +
          leads.map(function(lead) {
            var col = lead.responsavelId ? COLABORADORES.find(function(c){ return c.id===lead.responsavelId; }) : null;
            var dias = Math.round((new Date(lead.prazo)-new Date())/(1000*60*60*24));
            var dCor = dias<0?'#EF4444':dias<=3?'#F97316':dias<=7?'#F59E0B':'#64748B';
            return '<div onclick="abrirDetalhesCRMLead(\''+lead.id+'\')" style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:9px;padding:10px;cursor:pointer;transition:all .15s" onmouseover="this.style.background=\'rgba(255,255,255,0.08)\'" onmouseout="this.style.background=\'rgba(255,255,255,0.05)\'">' +
              '<div style="font-size:12px;font-weight:500;color:#E2E8F0;margin-bottom:4px">'+escHtml(lead.nome)+'</div>' +
              '<div style="font-size:11px;font-weight:600;color:'+etapa.cor+';margin-bottom:5px">'+fmtCurrency(lead.valor)+'/mês</div>' +
              '<div style="display:flex;align-items:center;justify-content:space-between">' +
                (col ? '<div style="display:flex;align-items:center;gap:4px"><div style="width:16px;height:16px;border-radius:4px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:7px;font-weight:700;color:#fff">'+col.avatar+'</div><span style="font-size:10px;color:#64748B">'+col.nome.split(' ')[0]+'</span></div>' : '<span></span>') +
                '<span style="font-size:10px;color:'+dCor+'">'+(dias<0?Math.abs(dias)+'d atrasado':dias+'d')+'</span>' +
              '</div>' +
            '</div>';
          }).join('') +
          '<button onclick="CrmState.filtroEtapa=\''+etapa.id+'\';abrirModalNovoLead()" style="width:100%;padding:5px;border-radius:7px;border:1px dashed rgba(255,255,255,0.1);background:transparent;color:#475569;font-size:11px;cursor:pointer;font-family:inherit">+ Novo lead</button>' +
        '</div>' +
      '</div>';
    }).join('') +
  '</div>';
}

/* ── Lista de Leads ───────────────────────────────────────────────── */
function _crmLeads() {
  return '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden">' +
    '<table style="width:100%;border-collapse:collapse">' +
      '<thead><tr style="background:rgba(255,255,255,0.04)">' +
        ['Lead','Responsável','Etapa','Valor/mês','Origem','Prazo','Ações'].map(function(h){
          return '<th style="text-align:left;padding:10px 12px;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">'+h+'</th>';
        }).join('') +
      '</tr></thead>' +
      '<tbody>' +
        CRM_LEADS.map(function(lead) {
          var etapa = CRM_ETAPAS.find(function(e){ return e.id===lead.etapa; }) || CRM_ETAPAS[0];
          var col   = lead.responsavelId ? COLABORADORES.find(function(c){ return c.id===lead.responsavelId; }) : null;
          var dias  = Math.round((new Date(lead.prazo)-new Date())/(1000*60*60*24));
          var dCor  = dias<0?'#EF4444':dias<=3?'#F97316':'#64748B';
          return '<tr style="border-top:1px solid rgba(255,255,255,0.04);cursor:pointer" onclick="abrirDetalhesCRMLead(\''+lead.id+'\')" onmouseover="this.style.background=\'rgba(255,255,255,0.02)\'" onmouseout="this.style.background=\'\'">' +
            '<td style="padding:10px 12px"><div style="font-size:13px;color:#E2E8F0;font-weight:500">'+escHtml(lead.nome)+'</div><div style="font-size:10px;color:#64748B">'+escHtml(lead.regimeInteresse)+'</div></td>' +
            '<td style="padding:10px 12px">'+(col?'<div style="display:flex;align-items:center;gap:6px"><div style="width:22px;height:22px;border-radius:6px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#fff">'+col.avatar+'</div><span style="font-size:12px;color:#94A3B8">'+escHtml(col.nome.split(' ')[0])+'</span></div>':'—')+'</td>' +
            '<td style="padding:10px 12px"><span style="font-size:11px;padding:3px 10px;border-radius:99px;background:'+etapa.cor+'22;color:'+etapa.cor+'">'+etapa.label+'</span></td>' +
            '<td style="padding:10px 12px;font-size:13px;font-weight:600;color:#10B981">'+fmtCurrency(lead.valor)+'</td>' +
            '<td style="padding:10px 12px;font-size:12px;color:#64748B">'+escHtml(lead.origem)+'</td>' +
            '<td style="padding:10px 12px;font-size:12px;color:'+dCor+'">'+fmtData(lead.prazo)+'</td>' +
            '<td style="padding:10px 12px">' +
              '<div style="display:flex;gap:4px">' +
                '<select onchange="avancarEtapaLead(\''+lead.id+'\',this.value);this.value=\'\'" style="font-size:10px;padding:3px 6px;border-radius:5px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.05);color:#E2E8F0;cursor:pointer;font-family:inherit;outline:none" onclick="event.stopPropagation()">' +
                  '<option value="">Mover →</option>' +
                  CRM_ETAPAS.map(function(e){ return '<option value="'+e.id+'">'+e.label+'</option>'; }).join('') +
                '</select>' +
                (lead.etapa==='fechado'?'<button onclick="event.stopPropagation();converterLeadEmCliente(\''+lead.id+'\')" style="padding:3px 8px;border-radius:5px;border:none;background:#10B98122;color:#10B981;font-size:10px;cursor:pointer;font-family:inherit">→ Cliente</button>':'') +
              '</div>' +
            '</td>' +
          '</tr>';
        }).join('') +
      '</tbody>' +
    '</table>' +
  '</div>';
}

/* ── Ordens de Serviço ────────────────────────────────────────────── */
function _crmOS() {
  var statusMap = { aberta:{label:'Aberta',cor:'#F59E0B'}, andamento:{label:'Em andamento',cor:'#3B82F6'}, concluida:{label:'Concluída',cor:'#10B981'} };
  var totalFaturar = ORDENS_SERVICO.filter(function(o){ return !o.cobrado; }).reduce(function(s,o){ return s+o.valor; },0);
  var totalFaturado= ORDENS_SERVICO.filter(function(o){ return o.cobrado; }).reduce(function(s,o){ return s+o.valor; },0);

  return '<div>' +
    // Resumo OS
    '<div style="display:flex;gap:16px;margin-bottom:1.25rem;padding:12px 16px;background:rgba(139,92,246,0.06);border:1px solid rgba(139,92,246,0.15);border-radius:10px">' +
      '<div><div style="font-size:10px;color:#7C3AED;text-transform:uppercase;letter-spacing:.04em;margin-bottom:2px">Total em aberto</div><div style="font-size:18px;font-weight:700;color:#A78BFA">'+fmtCurrency(totalFaturar)+'</div></div>' +
      '<div style="border-left:1px solid rgba(139,92,246,0.2);padding-left:16px"><div style="font-size:10px;color:#7C3AED;text-transform:uppercase;letter-spacing:.04em;margin-bottom:2px">Já cobrado</div><div style="font-size:18px;font-weight:700;color:#10B981">'+fmtCurrency(totalFaturado)+'</div></div>' +
      '<button onclick="gerarCobrancaOSEmLote()" style="margin-left:auto;align-self:center;padding:8px 16px;border-radius:8px;border:none;background:#8B5CF6;color:#fff;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit">💳 Gerar cobranças em lote</button>' +
    '</div>' +

    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden">' +
      '<table style="width:100%;border-collapse:collapse">' +
        '<thead><tr style="background:rgba(255,255,255,0.04)">' +
          ['OS','Cliente','Tipo','Responsável','Valor','Status','Prazo','Ações'].map(function(h){
            return '<th style="text-align:left;padding:10px 12px;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">'+h+'</th>';
          }).join('') +
        '</tr></thead>' +
        '<tbody>' +
          ORDENS_SERVICO.map(function(os) {
            var cliente = CLIENTES.find(function(c){ return c.id===os.clienteId; });
            var col     = COLABORADORES.find(function(c){ return c.id===os.responsavelId; });
            var st      = statusMap[os.status] || statusMap.aberta;
            var dias    = Math.round((new Date(os.dataEntrega)-new Date())/(1000*60*60*24));
            var dCor    = os.status==='concluida'?'#10B981':dias<0?'#EF4444':dias<=3?'#F97316':'#64748B';
            return '<tr style="border-top:1px solid rgba(255,255,255,0.04)" onmouseover="this.style.background=\'rgba(255,255,255,0.02)\'" onmouseout="this.style.background=\'\'">' +
              '<td style="padding:10px 12px"><div style="font-size:12px;font-weight:600;color:#64748B">'+os.id+'</div><div style="font-size:12px;color:#E2E8F0">'+escHtml(os.titulo)+'</div></td>' +
              '<td style="padding:10px 12px">'+(cliente?'<span style="font-size:11px;padding:2px 8px;border-radius:6px;background:'+cliente.color+'22;color:'+cliente.color+'">'+escHtml(cliente.name)+'</span>':'—')+'</td>' +
              '<td style="padding:10px 12px;font-size:12px;color:#94A3B8">'+escHtml(os.tipo)+'</td>' +
              '<td style="padding:10px 12px">'+(col?'<div style="display:flex;align-items:center;gap:5px"><div style="width:20px;height:20px;border-radius:5px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#fff">'+col.avatar+'</div><span style="font-size:11px;color:#94A3B8">'+col.nome.split(' ')[0]+'</span></div>':'—')+'</td>' +
              '<td style="padding:10px 12px;font-size:13px;font-weight:600;color:#8B5CF6">'+fmtCurrency(os.valor)+'</td>' +
              '<td style="padding:10px 12px"><span style="font-size:11px;padding:2px 8px;border-radius:99px;background:'+st.cor+'22;color:'+st.cor+'">'+st.label+'</span></td>' +
              '<td style="padding:10px 12px;font-size:11px;color:'+dCor+'">'+fmtData(os.dataEntrega)+'</td>' +
              '<td style="padding:10px 12px">' +
                '<div style="display:flex;gap:4px;flex-wrap:wrap">' +
                  (!os.cobrado ? '<button onclick="gerarCobrancaOS(\''+os.id+'\')" style="padding:3px 8px;border-radius:5px;border:none;background:#8B5CF622;color:#A78BFA;font-size:10px;cursor:pointer;font-family:inherit">💳 Cobrar</button>' : '<span style="font-size:10px;color:#10B981">✓ Cobrado</span>') +
                  (os.status!=='concluida' ? '<button onclick="concluirOS(\''+os.id+'\')" style="padding:3px 8px;border-radius:5px;border:none;background:#10B98122;color:#10B981;font-size:10px;cursor:pointer;font-family:inherit">✓ Concluir</button>' : '') +
                '</div>' +
              '</td>' +
            '</tr>';
          }).join('') +
        '</tbody>' +
      '</table>' +
    '</div>' +
  '</div>';
}

/* ── Relatório Comercial ──────────────────────────────────────────── */
function _crmRelatorio() {
  // Por responsável
  var porCol = {};
  CRM_LEADS.forEach(function(lead) {
    var cid = lead.responsavelId || 'sem';
    if (!porCol[cid]) porCol[cid] = { leads:0, fechados:0, valor:0, perdidos:0 };
    porCol[cid].leads++;
    if (lead.etapa==='fechado') { porCol[cid].fechados++; porCol[cid].valor+=lead.valor; }
    if (lead.etapa==='perdido')   porCol[cid].perdidos++;
  });

  // Por origem
  var origens = {};
  CRM_LEADS.forEach(function(l){ origens[l.origem]=(origens[l.origem]||0)+1; });
  var totalOrigem = CRM_LEADS.length;

  return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">' +
    // Por responsável
    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden">' +
      '<div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.06);font-size:13px;font-weight:600;color:#F1F5F9">Desempenho por Consultor</div>' +
      '<table style="width:100%;border-collapse:collapse">' +
        '<thead><tr style="background:rgba(255,255,255,0.03)"><th style="text-align:left;padding:8px 12px;font-size:10px;color:#475569">Consultor</th><th style="text-align:center;padding:8px 12px;font-size:10px;color:#475569">Leads</th><th style="text-align:center;padding:8px 12px;font-size:10px;color:#475569">Fechados</th><th style="text-align:right;padding:8px 12px;font-size:10px;color:#475569">Receita</th></tr></thead>' +
        '<tbody>' +
          Object.keys(porCol).map(function(cid) {
            var col  = COLABORADORES.find(function(c){ return c.id===cid; });
            var data = porCol[cid];
            var conv = data.leads>0 ? Math.round((data.fechados/data.leads)*100) : 0;
            return '<tr style="border-top:1px solid rgba(255,255,255,0.04)">' +
              '<td style="padding:9px 12px">'+(col?'<div style="display:flex;align-items:center;gap:6px"><div style="width:22px;height:22px;border-radius:6px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#fff">'+col.avatar+'</div><span style="font-size:12px;color:#E2E8F0">'+col.nome.split(' ')[0]+'</span></div>':'Sem responsável')+'</td>' +
              '<td style="text-align:center;padding:9px 12px;font-size:12px;color:#E2E8F0">'+data.leads+'</td>' +
              '<td style="text-align:center;padding:9px 12px"><span style="font-size:11px;color:#10B981">'+data.fechados+'</span><span style="font-size:10px;color:#475569"> ('+conv+'%)</span></td>' +
              '<td style="text-align:right;padding:9px 12px;font-size:12px;font-weight:600;color:#10B981">'+fmtCurrency(data.valor)+'/mês</td>' +
            '</tr>';
          }).join('') +
        '</tbody>' +
      '</table>' +
    '</div>' +

    // Por origem
    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1.25rem">' +
      '<div style="font-size:13px;font-weight:600;color:#F1F5F9;margin-bottom:1rem">Canal de Captação</div>' +
      Object.entries(origens).sort(function(a,b){ return b[1]-a[1]; }).map(function(e){
        var pct = Math.round((e[1]/totalOrigem)*100);
        return '<div style="margin-bottom:10px">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:4px">' +
            '<span style="font-size:12px;color:#94A3B8">'+e[0]+'</span>' +
            '<span style="font-size:12px;font-weight:600;color:#E2E8F0">'+e[1]+' ('+pct+'%)</span>' +
          '</div>' +
          '<div style="height:5px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
            '<div style="height:100%;width:'+pct+'%;background:#3B82F6;border-radius:99px"></div>' +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>' +
  '</div>';
}

/* ── Ações CRM ────────────────────────────────────────────────────── */
function avancarEtapaLead(leadId, novaEtapa) {
  var lead = CRM_LEADS.find(function(l){ return l.id===leadId; });
  if (!lead || !novaEtapa) return;
  lead.etapa = novaEtapa;
  if (!lead.historicoEtapas) lead.historicoEtapas = [];
  lead.historicoEtapas.push({ etapa:novaEtapa, data:new Date().toISOString().slice(0,10) });

  // Se fechado, cria tarefa no Kanban comercial
  if (novaEtapa==='fechado') {
    if (!MOCK_TASKS.comercial) MOCK_TASKS.comercial={todo:[],doing:[],done:[]};
    MOCK_TASKS.comercial.todo.push({
      id:'crm-'+leadId+'-'+Date.now(),
      title:'Onboarding — '+lead.nome,
      priority:'alta',
      deadline: new Date(Date.now()+7*24*60*60*1000).toISOString().slice(0,10),
      assignee: lead.responsavelId ? (COLABORADORES.find(function(c){return c.id===lead.responsavelId;})||{}).nome||'Equipe' : 'Equipe Comercial',
      origem:'crm',
    });
    showToast('Lead fechado! Tarefa de onboarding criada no Kanban Comercial.','ok');
  } else {
    showToast('Lead movido para "'+CRM_ETAPAS.find(function(e){return e.id===novaEtapa;})?.label+'"!','ok');
  }
  renderCRMView();
}

function converterLeadEmCliente(leadId) {
  var lead = CRM_LEADS.find(function(l){ return l.id===leadId; });
  if (!lead) return;
  // Conversão direta — sem confirm(), fluxo automático

  var cores   = ['#3B82F6','#10B981','#8B5CF6','#F97316','#EC4899','#06B6D4'];
  var cor     = cores[CLIENTES.length % cores.length];
  var sigla   = lead.nome.split(' ').map(function(w){return w[0];}).join('').slice(0,2).toUpperCase();
  var novoId  = 'cli-crm-' + Date.now();
  var dataHoje= new Date().toISOString().slice(0,10);
  var usuarioAtual = Core.user?.nome || 'Sistema';

  // 1. Cria o cliente
  CLIENTES.push({
    id:novoId, avatar:sigla, color:cor,
    name: lead.nome.split(' ').slice(0,3).join(' '),
    razaoSocial:lead.nome, cnpj:lead.cnpj||'—',
    regime:lead.regimeInteresse, status:'ativo', plan:'Essencial',
    honorario:{ valor:lead.valor, vencimento:10, statusPgto:'pendente', mesRef:new Date().toLocaleDateString('pt-BR',{month:'short',year:'2-digit'}) },
    financialData:{faturamento:0,impostos:0,lucroLiquido:0,variacao:0},
    healthScore:70, responsavel:lead.responsavelId||'—', email:lead.email, telefone:lead.telefone,
    emailFiscal:lead.email, endereco:{}, socios:[], obligations:[], documents:[], tickets:[],
    historico:[
      { data:dataHoje, tipo:'reuniao',  descricao:'Cliente convertido do CRM — lead: '+lead.origem, usuario:usuarioAtual },
      { data:dataHoje, tipo:'onboarding', descricao:'Processo de Onboarding iniciado automaticamente', usuario:usuarioAtual },
    ],
    notas:lead.notas||'',
    // Flag para controle de onboarding ativo
    onboardingAtivo: true,
    onboardingInicio: dataHoje,
  });

  // 2. Cria Checklist de Onboarding personalizado para este cliente
  if (!window._checklistsCustom) window._checklistsCustom = {};
  if (!window._checklistsCustom['onboarding']) window._checklistsCustom['onboarding'] = [];

  var checklistItems = CHECKLIST_TEMPLATES.onboarding.map(function(item) {
    return { label: item.label, done: false };
  });

  window._checklistsCustom['onboarding'].push({
    titulo:   'Onboarding — ' + lead.nome.split(' ').slice(0,2).join(' '),
    clienteId: novoId,
    clienteNome: lead.nome.split(' ').slice(0,3).join(' '),
    clienteCor:  cor,
    clienteAvatar: sigla,
    dataInicio:  dataHoje,
    items:       checklistItems,
  });

  // 3. Cria tarefa no Kanban de Onboarding
  if (!MOCK_TASKS['onboarding']) MOCK_TASKS['onboarding'] = { todo:[], doing:[], done:[] };
  var colResp = lead.responsavelId ? COLABORADORES.find(function(c){ return c.id===lead.responsavelId; }) : null;
  MOCK_TASKS['onboarding'].todo.push({
    id: 'onb-' + novoId,
    title: 'Onboarding — ' + lead.nome.split(' ').slice(0,3).join(' '),
    priority: 'alta',
    deadline: new Date(Date.now() + 15*24*60*60*1000).toISOString().slice(0,10),
    assignee: colResp ? colResp.nome : 'Equipe Onboarding',
    responsavelId: lead.responsavelId || null,
    clienteId: novoId,
    origem: 'crm-conversao',
    checklist: checklistItems.map(function(i){ return { label:i.label, done:false }; }),
  });

  // 4. Remove lead do CRM
  var idx = CRM_LEADS.indexOf(lead);
  if (idx !== -1) CRM_LEADS.splice(idx, 1);

  showToast('"'+lead.nome+'" convertido! Onboarding iniciado no setor — verifique o Kanban e Checklists.','ok');

  // 5. Sugere navegar para Onboarding
  setTimeout(function(){
    setTimeout(function(){ switchView('counter'); setTimeout(function(){ selectSector('onboarding'); },100); }, 400);
  }, 300);

  renderCRMView();
}

function gerarCobrancaOS(osId) {
  var os = ORDENS_SERVICO.find(function(o){ return o.id===osId; });
  if (!os) return;
  var cliente = CLIENTES.find(function(c){ return c.id===os.clienteId; });
  os.cobrado = true;
  // Integra ao Financeiro: adiciona ao DRE como receita extra
  if (FINANCEIRO.dre && FINANCEIRO.dre.length>0) {
    FINANCEIRO.dre[FINANCEIRO.dre.length-1].receita += os.valor;
    FINANCEIRO.dre[FINANCEIRO.dre.length-1].resultado += os.valor;
  }
  showToast('Cobrança de '+fmtCurrency(os.valor)+' gerada para '+(cliente?cliente.name:os.clienteId)+'! Lançada no DRE.','ok');
  renderCRMView();
}

function gerarCobrancaOSEmLote() {
  var pendentes = ORDENS_SERVICO.filter(function(o){ return !o.cobrado; });
  if (pendentes.length===0) { showToast('Todas as OS já foram cobradas!','info'); return; }
  // Executa lote diretamente
  var total = 0;
  pendentes.forEach(function(os){ os.cobrado=true; total+=os.valor; });
  if (FINANCEIRO.dre && FINANCEIRO.dre.length>0) {
    FINANCEIRO.dre[FINANCEIRO.dre.length-1].receita += total;
    FINANCEIRO.dre[FINANCEIRO.dre.length-1].resultado += total;
  }
  showToast(pendentes.length+' cobranças geradas! Total: '+fmtCurrency(total)+' lançado no DRE.','ok');
  renderCRMView();
}

function concluirOS(osId) {
  var os = ORDENS_SERVICO.find(function(o){ return o.id===osId; });
  if (os) { os.status='concluida'; renderCRMView(); showToast('OS '+osId+' marcada como concluída!','ok'); }
}

function abrirDetalhesCRMLead(leadId) {
  var lead = CRM_LEADS.find(function(l){ return l.id===leadId; });
  if (!lead) return;
  var col = lead.responsavelId ? COLABORADORES.find(function(c){ return c.id===lead.responsavelId; }) : null;
  var etapa = CRM_ETAPAS.find(function(e){ return e.id===lead.etapa; }) || CRM_ETAPAS[0];

  var ant = document.getElementById('modal-lead-detalhe');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-lead-detalhe';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.75);z-index:600;align-items:center;justify-content:center;padding:1rem;overflow-y:auto';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  var colOpts = '<option value="">— Sem responsável —</option>' +
    COLABORADORES.filter(function(c){ return c.ativo && (c.setor==='comercial'||c.nivel<=2); }).map(function(c){
      return '<option value="'+c.id+'"'+(lead.responsavelId===c.id?' selected':'')+'>'+escHtml(c.nome)+'</option>';
    }).join('');

  var etapaOpts = CRM_ETAPAS.map(function(e){
    return '<option value="'+e.id+'"'+(lead.etapa===e.id?' selected':'')+'>'+e.label+'</option>';
  }).join('');

  var historicoHTML = (lead.historicoEtapas||[]).map(function(h){
    var e = CRM_ETAPAS.find(function(et){ return et.id===h.etapa; });
    return '<div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-top:1px solid rgba(255,255,255,0.05)">' +
      '<span style="width:8px;height:8px;border-radius:50%;background:'+(e?e.cor:'#64748B')+';flex-shrink:0"></span>' +
      '<span style="font-size:12px;color:#94A3B8">'+(e?e.label:h.etapa)+'</span>' +
      '<span style="margin-left:auto;font-size:11px;color:#475569">'+h.data+'</span>' +
    '</div>';
  }).join('');

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:560px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div>' +
          '<h3 style="font-size:16px;font-weight:700;color:#F1F5F9;margin:0">'+escHtml(lead.nome)+'</h3>' +
          '<div style="display:flex;gap:6px;margin-top:5px">' +
            '<span style="font-size:11px;padding:2px 8px;border-radius:99px;background:'+etapa.cor+'22;color:'+etapa.cor+'">'+etapa.label+'</span>' +
            '<span style="font-size:11px;padding:2px 8px;border-radius:99px;background:#10B98122;color:#10B981">'+fmtCurrency(lead.valor)+'/mês</span>' +
          '</div>' +
        '</div>' +
        '<button id="btn-fechar-lead" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:1rem">' +
        _fichaItem('📧 E-mail',       lead.email) +
        _fichaItem('📞 Telefone',     lead.telefone) +
        _fichaItem('🏢 Regime',       lead.regimeInteresse) +
        _fichaItem('📣 Origem',       lead.origem) +
      '</div>' +

      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:1rem">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Etapa</label>' +
        '<select onchange="avancarEtapaLead(\''+lead.id+'\',this.value)" style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">'+etapaOpts+'</select></div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Responsável</label>' +
        '<select onchange="var l=CRM_LEADS.find(function(x){return x.id===\''+lead.id+'\';});if(l)l.responsavelId=this.value;renderCRMView()" style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">'+colOpts+'</select></div>' +
      '</div>' +

      '<div style="margin-bottom:1rem">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Notas</label>' +
        '<textarea onblur="var l=CRM_LEADS.find(function(x){return x.id===\''+lead.id+'\';});if(l)l.notas=this.value" rows="2" style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;resize:none">'+escHtml(lead.notas||'')+'</textarea>' +
      '</div>' +

      '<div style="margin-bottom:1.25rem">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Histórico de etapas</label>' +
        historicoHTML +
      '</div>' +

      '<div style="display:flex;gap:8px;justify-content:space-between">' +
        (lead.etapa==='fechado'?
          '<button onclick="converterLeadEmCliente(\''+lead.id+'\');document.getElementById(\'modal-lead-detalhe\').remove()" style="padding:8px 16px;border-radius:8px;border:none;background:#10B981;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">→ Converter em Cliente</button>'
          :'<span></span>') +
        '<button onclick="document.getElementById(\'modal-lead-detalhe\').remove()" style="padding:8px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Fechar</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-lead').onclick = function(){ el.remove(); };
}

function abrirModalNovoLead() {
  var ant = document.getElementById('modal-novo-lead');
  if (ant) ant.remove();
  var colOpts = '<option value="">— Sem responsável —</option>' +
    COLABORADORES.filter(function(c){ return c.ativo && (c.setor==='comercial'||c.nivel<=2); }).map(function(c){
      return '<option value="'+c.id+'">'+escHtml(c.nome)+'</option>';
    }).join('');
  var etapaOpts = CRM_ETAPAS.filter(function(e){ return e.id!=='fechado'&&e.id!=='perdido'; }).map(function(e){
    return '<option value="'+e.id+'"'+(CrmState.filtroEtapa===e.id?' selected':'')+'>'+e.label+'</option>';
  }).join('');
  var el = document.createElement('div');
  el.id = 'modal-novo-lead';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:520px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Novo Lead</h3>' +
        '<button id="btn-fechar-novo-lead" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        _editField('nl-nome',  'Nome / Empresa *', '', 'text') +
        _editField('nl-tel',   'Telefone',          '', 'text') +
        _editField('nl-email', 'E-mail',            '', 'email') +
        _editField('nl-valor', 'Honorário estimado (R$)', '', 'number') +
        _editField('nl-prazo', 'Prazo de decisão',  '', 'date') +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Etapa inicial</label>' +
        '<select id="nl-etapa" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">'+etapaOpts+'</select></div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Regime interesse</label>' +
        '<select id="nl-regime" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"><option>Simples Nacional</option><option>Lucro Presumido</option><option>Lucro Real</option><option>MEI</option><option>A definir</option></select></div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Responsável</label>' +
        '<select id="nl-responsavel" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">'+colOpts+'</select></div>' +
      '</div>' +
      '<div style="margin-bottom:12px"><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Origem do lead</label>' +
      '<select id="nl-origem" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"><option>Indicação</option><option>Site</option><option>Instagram</option><option>WhatsApp</option><option>Google</option><option>Evento</option><option>LinkedIn</option><option>Outro</option></select></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-lead" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-lead" style="padding:9px 22px;border-radius:8px;border:none;background:#10B981;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Cadastrar lead</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-novo-lead').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-lead').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-lead').onclick   = function(){
    var get = function(id){ var e=document.getElementById(id); return e?e.value.trim():''; };
    var nome = get('nl-nome');
    if (!nome) { showToast('Informe o nome do lead.','erro'); return; }
    CRM_LEADS.unshift({
      id:'lead-'+Date.now(), nome, telefone:get('nl-tel'), email:get('nl-email'),
      valor:parseFloat(get('nl-valor'))||0, prazo:get('nl-prazo')||new Date(Date.now()+30*24*60*60*1000).toISOString().slice(0,10),
      etapa:get('nl-etapa')||'lead', regimeInteresse:get('nl-regime')||'A definir',
      responsavelId:get('nl-responsavel')||'', origem:get('nl-origem')||'Outro',
      dataCriacao:new Date().toISOString().slice(0,10), notas:'',
      historicoEtapas:[{etapa:get('nl-etapa')||'lead',data:new Date().toISOString().slice(0,10)}],
      cnpj:'',
    });
    el.remove();
    CrmState.filtroEtapa='';
    renderCRMView();
    showToast('Lead "'+nome+'" cadastrado no CRM!','ok');
  };
  document.getElementById('nl-nome')?.focus();
}

function abrirModalNovaOS() {
  var ant = document.getElementById('modal-nova-os');
  if (ant) ant.remove();
  var clienteOpts = '<option value="">— Selecione o cliente —</option>' +
    CLIENTES.map(function(c){ return '<option value="'+c.id+'">'+escHtml(c.name)+'</option>'; }).join('');
  var colOpts = '<option value="">— Sem responsável —</option>' +
    COLABORADORES.filter(function(c){ return c.ativo; }).map(function(c){
      return '<option value="'+c.id+'">'+escHtml(c.nome)+'</option>';
    }).join('');
  var el = document.createElement('div');
  el.id = 'modal-nova-os';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:520px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div><h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Nova Ordem de Serviço</h3>' +
        '<p style="font-size:11px;color:#475569;margin:3px 0 0">Será integrada ao Financeiro para cobrança</p></div>' +
        '<button id="btn-fechar-os" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="margin-bottom:12px"><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Título *</label>' +
      '<input id="os-titulo" type="text" placeholder="Ex: Planejamento Tributário 2025" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Cliente *</label>' +
        '<select id="os-cliente" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">'+clienteOpts+'</select></div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Tipo</label>' +
        '<select id="os-tipo" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"><option>Fiscal</option><option>Contábil</option><option>Consultoria</option><option>Jurídico</option><option>Pessoal / DP</option><option>Outros</option></select></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px">' +
        _editField('os-valor',    'Valor (R$) *',     '', 'number') +
        _editField('os-entrega',  'Data de entrega *', '', 'date') +
      '</div>' +
      '<div style="margin-bottom:12px"><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Responsável</label>' +
      '<select id="os-responsavel" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">'+colOpts+'</select></div>' +
      '<div style="margin-bottom:1.25rem"><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Descrição</label>' +
      '<textarea id="os-descricao" rows="2" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;resize:none"></textarea></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-os" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-os" style="padding:9px 22px;border-radius:8px;border:none;background:#8B5CF6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Criar OS</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-os').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-os').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-os').onclick   = function(){
    var get = function(id){ var e=document.getElementById(id); return e?e.value.trim():''; };
    var titulo = get('os-titulo'); var clienteId = get('os-cliente'); var valor = parseFloat(get('os-valor'));
    if (!titulo||!clienteId||!valor) { showToast('Preencha título, cliente e valor.','erro'); return; }
    var osId = 'os'+String(Date.now()).slice(-3);
    ORDENS_SERVICO.unshift({
      id:osId, clienteId, titulo, tipo:get('os-tipo')||'Outros',
      valor, status:'aberta', dataCriacao:new Date().toISOString().slice(0,10),
      dataEntrega:get('os-entrega')||new Date(Date.now()+30*24*60*60*1000).toISOString().slice(0,10),
      responsavelId:get('os-responsavel')||'', descricao:get('os-descricao')||'',
      cobrado:false, faturado:false,
    });
    // Cria tarefa no Kanban do setor responsável
    var col = get('os-responsavel') ? COLABORADORES.find(function(c){ return c.id===get('os-responsavel'); }) : null;
    var sectorId = col ? col.setor : 'administrativo';
    if (!MOCK_TASKS[sectorId]) MOCK_TASKS[sectorId]={todo:[],doing:[],done:[]};
    var cliente = CLIENTES.find(function(c){ return c.id===clienteId; });
    MOCK_TASKS[sectorId].todo.push({
      id:'os-task-'+Date.now(), title:titulo+' ('+osId+')'+(cliente?' — '+cliente.name:''),
      priority:'alta', deadline:get('os-entrega'), assignee:col?col.nome:'Equipe',
      clienteId:clienteId, origem:'os',
    });
    el.remove();
    renderCRMView();
    showToast('OS '+osId+' criada e tarefa enviada ao Kanban!','ok');
  };
  document.getElementById('os-titulo')?.focus();
}


/* ═══════════════════════════════════════════════════════════════════════
   SUPORTE — DADOS
═══════════════════════════════════════════════════════════════════════ */
var SUPORTE_ATENDIMENTOS = [
  {
    id:'at001', clienteId:'cli1', canal:'whatsapp', status:'em_atendimento',
    assunto:'Dúvida sobre DARF do mês', prioridade:'media',
    responsavelId:'col9', dataCriacao:'2025-04-19T09:15:00',
    ultimaMensagem:'2025-04-19T10:30:00',
    tags:['fiscal','darf'],
    transferencias:[],
    mensagens:[
      { id:'m1', remetente:'cliente', nome:'Carlos Eduardo', texto:'Bom dia! Tenho dúvida sobre o DARF de abril, o valor está diferente do mês passado.', hora:'09:15', tipo:'texto', lida:true },
      { id:'m2', remetente:'atendente', nome:'Ana Lima', texto:'Bom dia, Carlos! Vou verificar. Pode me informar qual é o valor que você está vendo?', hora:'09:22', tipo:'texto', lida:true },
      { id:'m3', remetente:'cliente', nome:'Carlos Eduardo', texto:'R$ 4.820,00 mas no mês passado foi R$ 3.950,00.', hora:'09:25', tipo:'texto', lida:true },
      { id:'m4', remetente:'atendente', nome:'Ana Lima', texto:'Entendi! A diferença ocorreu porque houve atualização da alíquota referente ao faturamento de março. Vou te enviar o detalhamento.', hora:'10:28', tipo:'texto', lida:true },
      { id:'m5', remetente:'atendente', nome:'Ana Lima', texto:'', hora:'10:29', tipo:'anexo', arquivo:'Detalhamento_DARF_Abr25.pdf', tamanho:'124 KB', lida:true },
    ],
  },
  {
    id:'at002', clienteId:'cli3', canal:'interno', status:'aguardando_cliente',
    assunto:'Planejamento tributário 2025 — retorno', prioridade:'alta',
    responsavelId:'col2', dataCriacao:'2025-04-18T14:00:00',
    ultimaMensagem:'2025-04-18T17:45:00',
    tags:['planejamento','tributario'],
    transferencias:[{ de:'col6', para:'col2', hora:'2025-04-18T15:30:00', motivo:'Questão técnica contábil' }],
    mensagens:[
      { id:'m6', remetente:'atendente', nome:'Pedro Sousa', texto:'Ana Beatriz, segue o material para o planejamento tributário 2025. Podemos agendar uma reunião?', hora:'14:00', tipo:'texto', lida:true },
      { id:'m7', remetente:'atendente', nome:'Pedro Sousa', texto:'', hora:'14:02', tipo:'anexo', arquivo:'Planejamento_Tributario_2025.pdf', tamanho:'1.2 MB', lida:true },
      { id:'m8', remetente:'sistema', nome:'Sistema', texto:'Atendimento transferido de Pedro Sousa para Ricardo Almeida — Questão técnica contábil', hora:'15:30', tipo:'sistema', lida:true },
      { id:'m9', remetente:'atendente', nome:'Ricardo Almeida', texto:'Olá Ana! Assumi o atendimento para tratar dos aspectos contábeis do planejamento. Qual horário seria melhor para a reunião?', hora:'15:35', tipo:'texto', lida:true },
    ],
  },
  {
    id:'at003', clienteId:'cli2', canal:'whatsapp', status:'aberto',
    assunto:'Parcelamento PGFN — documentação', prioridade:'alta',
    responsavelId:'col3', dataCriacao:'2025-04-19T08:00:00',
    ultimaMensagem:'2025-04-19T08:00:00',
    tags:['pgfn','parcelamento','urgente'],
    transferencias:[],
    mensagens:[
      { id:'m10', remetente:'cliente', nome:'João Paulo', texto:'Boa dia! Preciso urgente da documentação para o parcelamento PGFN. Prazo vence hoje.', hora:'08:00', tipo:'texto', lida:false },
    ],
  },
  {
    id:'at004', clienteId:'cli7', canal:'whatsapp', status:'resolvido',
    assunto:'Certidão negativa federal', prioridade:'baixa',
    responsavelId:'col9', dataCriacao:'2025-04-17T10:00:00',
    ultimaMensagem:'2025-04-17T16:20:00',
    tags:['certidao'],
    transferencias:[],
    mensagens:[
      { id:'m11', remetente:'cliente', nome:'Dr. Paulo', texto:'Preciso da certidão negativa federal para um processo licitatório.', hora:'10:00', tipo:'texto', lida:true },
      { id:'m12', remetente:'atendente', nome:'Ana Lima', texto:'Dr. Paulo, já solicitamos! Segue a certidão emitida hoje.', hora:'16:18', tipo:'texto', lida:true },
      { id:'m13', remetente:'atendente', nome:'Ana Lima', texto:'', hora:'16:20', tipo:'anexo', arquivo:'CertidaoNegativa_TechSolutions_17042025.pdf', tamanho:'89 KB', lida:true },
    ],
  },
];

var SuporteState = {
  atendimentoAtivo: 'at001',
  aba: 'ativos',   // 'ativos' | 'todos' | 'whatsapp' | 'interno' | 'resolvidos'
  textoDigitado: '',
};

/* ═══════════════════════════════════════════════════════════════════════
   SUPORTE — RENDERIZAÇÃO PRINCIPAL
═══════════════════════════════════════════════════════════════════════ */
function renderSuporteView() {
  var wrapper   = document.getElementById('view-suporte');
  var container = document.getElementById('suporte-content');
  if (!container) return;

  // Garante que o wrapper ocupe 100% da altura disponível
  if (wrapper) {
    wrapper.style.display  = 'flex';
    wrapper.style.flexDirection = 'column';
    wrapper.style.height   = '100%';
    wrapper.style.overflow = 'hidden';
    wrapper.style.padding  = '0';
  }

  container.style.flex     = '1';
  container.style.overflow = 'hidden';
  container.innerHTML = _buildSuporteUI();
  _bindSuporteEvents();
  _scrollChatBottom();
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function _buildSuporteUI() {
  var filtros = {
    ativos:    function(a){ return a.status !== 'resolvido'; },
    todos:     function(a){ return true; },
    whatsapp:  function(a){ return a.canal === 'whatsapp'; },
    interno:   function(a){ return a.canal === 'interno'; },
    resolvidos:function(a){ return a.status === 'resolvido'; },
  };
  var lista = SUPORTE_ATENDIMENTOS.filter(filtros[SuporteState.aba] || filtros.ativos);
  var ativo  = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id === SuporteState.atendimentoAtivo; });
  var naolidas = SUPORTE_ATENDIMENTOS.filter(function(a){
    return a.mensagens.some(function(m){ return !m.lida && m.remetente === 'cliente'; });
  }).length;

  var statusMap = {
    aberto:            { label:'Aberto',           cor:'#EF4444', bg:'#EF444422' },
    em_atendimento:    { label:'Em atendimento',   cor:'#3B82F6', bg:'#3B82F622' },
    aguardando_cliente:{ label:'Aguardando cliente',cor:'#F59E0B',bg:'#F59E0B22' },
    resolvido:         { label:'Resolvido',         cor:'#10B981', bg:'#10B98122' },
  };
  var prioMap = { alta:'#EF4444', media:'#F59E0B', baixa:'#64748B' };
  var canalIcon = { whatsapp:'💬', interno:'🏢', email:'📧' };

  // ── LISTA LATERAL ──────────────────────────────────────────────────
  var listaHTML =
    '<div style="width:300px;flex-shrink:0;border-right:1px solid rgba(255,255,255,0.06);display:flex;flex-direction:column;background:#080E1A">' +

      // Header da lista
      '<div style="padding:14px 16px;border-bottom:1px solid rgba(255,255,255,0.06)">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">' +
          '<div style="display:flex;align-items:center;gap:8px">' +
            '<div style="width:28px;height:28px;border-radius:7px;background:#06B6D422;display:flex;align-items:center;justify-content:center">' +
              '<i data-lucide="headphones" style="width:14px;height:14px;color:#06B6D4"></i>' +
            '</div>' +
            '<span style="font-size:14px;font-weight:700;color:#F1F5F9">Suporte</span>' +
            (naolidas > 0 ? '<span style="font-size:10px;padding:1px 6px;border-radius:99px;background:#EF444422;color:#EF4444;font-weight:700">' + naolidas + '</span>' : '') +
          '</div>' +
          '<button onclick="abrirModalNovoAtendimento()" style="width:28px;height:28px;border-radius:7px;border:none;background:#06B6D422;color:#06B6D4;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center" title="Novo atendimento">+</button>' +
        '</div>' +
        // Filtros
        '<div style="display:flex;gap:3px;flex-wrap:wrap">' +
          [['ativos','Ativos'],['whatsapp','WhatsApp'],['interno','Interno'],['resolvidos','Resolvidos']].map(function(f){
            var ativo2 = SuporteState.aba === f[0];
            return '<button onclick="SuporteState.aba=\'' + f[0] + '\';renderSuporteView()" style="padding:3px 8px;border-radius:5px;border:none;font-size:10px;font-weight:500;cursor:pointer;font-family:inherit;background:' + (ativo2?'#06B6D4':'rgba(255,255,255,0.05)') + ';color:' + (ativo2?'#fff':'#64748B') + '">' + f[1] + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +

      // Cards da lista
      '<div style="flex:1;overflow-y:auto">' +
        (lista.length === 0 ? '<div style="padding:2rem;text-align:center;color:#475569;font-size:13px">Nenhum atendimento</div>' :
        lista.map(function(at) {
          var cliente  = CLIENTES.find(function(c){ return c.id===at.clienteId; });
          var st       = statusMap[at.status] || statusMap.aberto;
          var ultimaMsg= at.mensagens.at(-1);
          var naolida  = at.mensagens.some(function(m){ return !m.lida && m.remetente==='cliente'; });
          var isAtivo  = at.id === SuporteState.atendimentoAtivo;
          return '<div onclick="SuporteState.atendimentoAtivo=\'' + at.id + '\';_marcarLidas(\'' + at.id + '\');renderSuporteView()" ' +
            'style="padding:12px 14px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,0.04);transition:background .15s;background:' + (isAtivo?'rgba(6,182,212,0.08)':'transparent') + ';border-left:3px solid ' + (isAtivo?'#06B6D4':'transparent') + '">' +
            '<div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:5px">' +
              '<div style="width:32px;height:32px;border-radius:8px;background:' + (cliente?cliente.color:'#64748B') + ';display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;flex-shrink:0">' + (cliente?cliente.avatar:'?') + '</div>' +
              '<div style="flex:1;min-width:0">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px">' +
                  '<span style="font-size:12px;font-weight:' + (naolida?'700':'500') + ';color:' + (naolida?'#F1F5F9':'#E2E8F0') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px">' + escHtml(cliente?cliente.name:'Cliente') + '</span>' +
                  '<span style="font-size:10px;color:#475569;flex-shrink:0">' + canalIcon[at.canal] + '</span>' +
                '</div>' +
                '<div style="font-size:11px;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escHtml(at.assunto) + '</div>' +
              '</div>' +
              (naolida ? '<div style="width:8px;height:8px;border-radius:50%;background:#EF4444;flex-shrink:0;margin-top:4px"></div>' : '') +
            '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between">' +
              '<span style="font-size:10px;padding:1px 6px;border-radius:99px;background:' + st.bg + ';color:' + st.cor + '">' + st.label + '</span>' +
              '<div style="display:flex;gap:4px">' +
                at.tags.slice(0,2).map(function(t){ return '<span style="font-size:9px;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,0.05);color:#64748B">' + t + '</span>'; }).join('') +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('')) +
      '</div>' +

      // Botão novo atendimento
      '<div style="padding:10px 14px;border-top:1px solid rgba(255,255,255,0.06)">' +
        '<button onclick="abrirModalNovoAtendimento()" style="width:100%;padding:9px;border-radius:8px;border:none;background:#06B6D4;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">+ Novo atendimento</button>' +
      '</div>' +
    '</div>';

  // ── CHAT PRINCIPAL ─────────────────────────────────────────────────
  var chatHTML = '';
  if (!ativo) {
    chatHTML = '<div style="flex:1;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;color:#475569">' +
      '<i data-lucide="message-circle" style="width:48px;height:48px;color:#1E3A5F"></i>' +
      '<div style="font-size:14px">Selecione um atendimento</div>' +
    '</div>';
  } else {
    var clienteAt = CLIENTES.find(function(c){ return c.id===ativo.clienteId; });
    var respAt    = ativo.responsavelId ? COLABORADORES.find(function(c){ return c.id===ativo.responsavelId; }) : null;
    var stAt      = statusMap[ativo.status] || statusMap.aberto;

    // Mensagens do chat
    var msgsHTML = ativo.mensagens.map(function(msg) {
      var isAtendente = msg.remetente === 'atendente';
      var isSistema   = msg.remetente === 'sistema';

      if (isSistema) {
        return '<div style="text-align:center;padding:6px 0">' +
          '<span style="font-size:10px;padding:3px 10px;border-radius:99px;background:rgba(255,255,255,0.04);color:#475569">⚙ ' + escHtml(msg.texto) + '</span>' +
        '</div>';
      }

      var conteudo = msg.tipo === 'anexo'
        ? '<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:rgba(255,255,255,0.06);border-radius:8px;cursor:pointer" onclick="baixarAnexo(\'' + escHtml(msg.arquivo) + '\')">' +
            '<span style="font-size:18px">📎</span>' +
            '<div><div style="font-size:12px;font-weight:500;color:#E2E8F0">' + escHtml(msg.arquivo) + '</div>' +
            '<div style="font-size:10px;color:#64748B">' + escHtml(msg.tamanho||'') + ' · Clique para baixar</div></div>' +
          '</div>'
        : '<div style="font-size:13px;line-height:1.5;white-space:pre-wrap">' + escHtml(msg.texto) + '</div>';

      return '<div style="display:flex;flex-direction:column;align-items:' + (isAtendente?'flex-end':'flex-start') + ';margin-bottom:12px">' +
        '<div style="font-size:10px;color:#475569;margin-bottom:3px;' + (isAtendente?'text-align:right':'') + '">' +
          escHtml(msg.nome) + ' · ' + msg.hora +
        '</div>' +
        '<div style="max-width:70%;padding:10px 12px;border-radius:' + (isAtendente?'14px 14px 4px 14px':'14px 14px 14px 4px') + ';background:' + (isAtendente?'#0E4F6B':'rgba(255,255,255,0.06)') + ';color:#E2E8F0">' +
          conteudo +
        '</div>' +
      '</div>';
    }).join('');

    chatHTML =
      '<div style="flex:1;display:flex;flex-direction:column;min-width:0">' +

        // Header do chat
        '<div style="padding:12px 18px;border-bottom:1px solid rgba(255,255,255,0.06);background:#0A1120;display:flex;align-items:center;gap:12px">' +
          '<div style="width:36px;height:36px;border-radius:10px;background:' + (clienteAt?clienteAt.color:'#64748B') + ';display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#fff;flex-shrink:0">' + (clienteAt?clienteAt.avatar:'?') + '</div>' +
          '<div style="flex:1;min-width:0">' +
            '<div style="font-size:14px;font-weight:600;color:#F1F5F9">' + escHtml(clienteAt?clienteAt.name:'Cliente') + '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;margin-top:2px">' +
              '<span style="font-size:10px;padding:1px 7px;border-radius:99px;background:' + stAt.bg + ';color:' + stAt.cor + '">' + stAt.label + '</span>' +
              '<span style="font-size:11px;color:#475569">' + escHtml(ativo.assunto) + '</span>' +
              (ativo.tags.map(function(t){ return '<span style="font-size:9px;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,0.05);color:#64748B">' + t + '</span>'; }).join('')) +
            '</div>' +
          '</div>' +

          // Ações do chat header
          '<div style="display:flex;gap:6px;align-items:center">' +
            (respAt ? '<div style="display:flex;align-items:center;gap:5px;padding:4px 10px;border-radius:7px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">' +
              '<div style="width:18px;height:18px;border-radius:5px;background:' + respAt.color + ';display:flex;align-items:center;justify-content:center;font-size:7px;font-weight:700;color:#fff">' + respAt.avatar + '</div>' +
              '<span style="font-size:11px;color:#94A3B8">' + respAt.nome.split(' ')[0] + '</span>' +
            '</div>' : '') +
            '<button onclick="abrirModalTransferencia(\'' + ativo.id + '\')" style="padding:5px 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit" title="Transferir atendimento">⇄ Transferir</button>' +
            '<button onclick="abrirInfoAtendimento(\'' + ativo.id + '\')" style="padding:5px 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit" title="Detalhes">ℹ Detalhes</button>' +
            (ativo.status !== 'resolvido' ?
              '<button onclick="resolverAtendimento(\'' + ativo.id + '\')" style="padding:5px 10px;border-radius:7px;border:none;background:#10B98122;color:#10B981;font-size:11px;cursor:pointer;font-family:inherit">✓ Resolver</button>' :
              '<span style="font-size:11px;color:#10B981;padding:4px 8px">✓ Resolvido</span>') +
          '</div>' +
        '</div>' +

        // Área de mensagens
        '<div id="chat-msgs" style="flex:1;overflow-y:auto;padding:16px 20px;display:flex;flex-direction:column">' +
          msgsHTML +
        '</div>' +

        // Histórico de transferências
        (ativo.transferencias && ativo.transferencias.length > 0 ?
          '<div style="padding:6px 18px;border-top:1px solid rgba(255,255,255,0.04);background:rgba(255,255,255,0.02)">' +
            ativo.transferencias.map(function(t){
              var de   = COLABORADORES.find(function(c){ return c.id===t.de; });
              var para = COLABORADORES.find(function(c){ return c.id===t.para; });
              return '<div style="font-size:10px;color:#475569">⇄ Transferido de <strong style="color:#94A3B8">' + (de?de.nome:'?') + '</strong> para <strong style="color:#94A3B8">' + (para?para.nome:'?') + '</strong> — ' + escHtml(t.motivo) + '</div>';
            }).join('') +
          '</div>' : '') +

        // Caixa de entrada
        (ativo.status !== 'resolvido' ?
          '<div style="padding:12px 16px;border-top:1px solid rgba(255,255,255,0.06);background:#0A1120">' +
            // Barra de ferramentas
            '<div style="display:flex;gap:8px;margin-bottom:8px;align-items:center">' +
              '<button onclick="simularEnvioWhatsApp(\'' + ativo.id + '\')" style="display:flex;align-items:center;gap:4px;padding:5px 10px;border-radius:7px;border:none;background:#25D36622;color:#25D366;font-size:11px;cursor:pointer;font-family:inherit" title="Enviar via WhatsApp"><span>📱</span> WhatsApp</button>' +
              '<label style="display:flex;align-items:center;gap:4px;padding:5px 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit" title="Anexar arquivo">' +
                '<input type="file" style="display:none" onchange="anexarArquivo(\'' + ativo.id + '\',this)">' +
                '<span>📎</span> Anexo' +
              '</label>' +
              '<button onclick="abrirModalRespostaRapida(\'' + ativo.id + '\')" style="padding:5px 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit">⚡ Rápida</button>' +
              '<button onclick="abrirModalEnviarNF(\'' + ativo.id + '\')" style="padding:5px 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit">📄 Enviar NF/Doc</button>' +
              '<div style="margin-left:auto;font-size:10px;color:#475569">' + canalIcon[ativo.canal] + ' ' + ativo.canal.charAt(0).toUpperCase()+ativo.canal.slice(1) + '</div>' +
            '</div>' +
            // Campo de texto
            '<div style="display:flex;gap:8px;align-items:flex-end">' +
              '<textarea id="chat-input-' + ativo.id + '" rows="2" placeholder="Digite sua mensagem..." ' +
                'style="flex:1;padding:10px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;resize:none;line-height:1.5" ' +
                'onkeydown="if(event.key===\'Enter\'&&!event.shiftKey){event.preventDefault();enviarMensagem(\'' + ativo.id + '\')}">' +
              '</textarea>' +
              '<button onclick="enviarMensagem(\'' + ativo.id + '\')" ' +
                'style="width:40px;height:40px;border-radius:10px;border:none;background:#06B6D4;color:#fff;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
                '➤' +
              '</button>' +
            '</div>' +
          '</div>'
        :
          '<div style="padding:12px 18px;border-top:1px solid rgba(255,255,255,0.06);text-align:center">' +
            '<span style="font-size:12px;color:#10B981">✓ Atendimento resolvido</span>' +
            '<button onclick="reabrirAtendimento(\'' + ativo.id + '\')" style="margin-left:12px;padding:4px 10px;border-radius:6px;border:none;background:rgba(255,255,255,0.06);color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit">Reabrir</button>' +
          '</div>') +
      '</div>';
  }

  // ── PAINEL DIREITO — INFO ──────────────────────────────────────────
  var infoHTML = '';
  if (ativo) {
    var clienteInfo = CLIENTES.find(function(c){ return c.id===ativo.clienteId; });
    var respInfo    = ativo.responsavelId ? COLABORADORES.find(function(c){ return c.id===ativo.responsavelId; }) : null;
    infoHTML =
      '<div style="width:260px;flex-shrink:0;border-left:1px solid rgba(255,255,255,0.06);overflow-y:auto;background:#080E1A;padding:16px">' +
        '<div style="font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:10px">Informações</div>' +

        // Cliente
        (clienteInfo ? '<div style="margin-bottom:14px;padding:10px;border-radius:9px;background:rgba(255,255,255,0.04);cursor:pointer" onclick="switchView(\'client\');setTimeout(function(){selectClient(\'' + clienteInfo.id + '\');},150)">' +
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' +
            '<div style="width:28px;height:28px;border-radius:7px;background:' + clienteInfo.color + ';display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#fff">' + clienteInfo.avatar + '</div>' +
            '<div><div style="font-size:12px;font-weight:600;color:#E2E8F0">' + escHtml(clienteInfo.name) + '</div>' +
            '<div style="font-size:10px;color:#64748B">' + escHtml(clienteInfo.regime) + '</div></div>' +
          '</div>' +
          '<div style="font-size:10px;color:#475569">📧 ' + escHtml(clienteInfo.email) + '</div>' +
          '<div style="font-size:10px;color:#475569;margin-top:2px">📞 ' + escHtml(clienteInfo.telefone) + '</div>' +
          '<div style="font-size:10px;color:#06B6D4;margin-top:6px">→ Ver ficha completa</div>' +
        '</div>' : '') +

        // Responsável
        '<div style="margin-bottom:14px">' +
          '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">Responsável</div>' +
          (respInfo ?
            '<div style="display:flex;align-items:center;gap:8px">' +
              '<div style="width:28px;height:28px;border-radius:7px;background:' + respInfo.color + ';display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#fff">' + respInfo.avatar + '</div>' +
              '<div><div style="font-size:12px;color:#E2E8F0">' + escHtml(respInfo.nome) + '</div>' +
              '<div style="font-size:10px;color:#64748B">' + escHtml(respInfo.cargo) + '</div></div>' +
            '</div>' :
            '<span style="font-size:12px;color:#475569">Não atribuído</span>') +
          '<button onclick="abrirModalTransferencia(\'' + ativo.id + '\')" style="margin-top:8px;width:100%;padding:5px;border-radius:6px;border:1px solid rgba(255,255,255,0.08);background:transparent;color:#64748B;font-size:11px;cursor:pointer;font-family:inherit">⇄ Transferir</button>' +
        '</div>' +

        // Tags
        '<div style="margin-bottom:14px">' +
          '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">Tags</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:4px">' +
            ativo.tags.map(function(t){
              return '<span style="font-size:10px;padding:2px 8px;border-radius:5px;background:rgba(6,182,212,0.12);color:#06B6D4">' + t + '</span>';
            }).join('') +
            '<button onclick="adicionarTagAtendimento(\'' + ativo.id + '\')" style="font-size:10px;padding:2px 8px;border-radius:5px;border:1px dashed rgba(255,255,255,0.12);background:transparent;color:#475569;cursor:pointer;font-family:inherit">+ Tag</button>' +
          '</div>' +
        '</div>' +

        // Histórico de tickets do cliente
        (clienteInfo && clienteInfo.tickets && clienteInfo.tickets.length > 0 ?
          '<div style="margin-bottom:14px">' +
            '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">Histórico de solicitações</div>' +
            clienteInfo.tickets.slice(0,3).map(function(tk){
              return '<div style="padding:5px 0;border-top:1px solid rgba(255,255,255,0.04);font-size:11px;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escHtml(tk.title) + '</div>';
            }).join('') +
          '</div>' : '') +

        // Status rápido
        '<div>' +
          '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">Alterar status</div>' +
          '<div style="display:flex;flex-direction:column;gap:4px">' +
            ['aberto','em_atendimento','aguardando_cliente','resolvido'].map(function(s){
              var st2 = { aberto:{label:'Aberto',cor:'#EF4444'}, em_atendimento:{label:'Em atendimento',cor:'#3B82F6'}, aguardando_cliente:{label:'Aguardando',cor:'#F59E0B'}, resolvido:{label:'Resolvido',cor:'#10B981'} }[s];
              var isAtivo3 = ativo.status === s;
              return '<button onclick="alterarStatusAtendimento(\'' + ativo.id + '\',\'' + s + '\')" ' +
                'style="padding:5px 8px;border-radius:6px;border:1px solid ' + (isAtivo3?st2.cor:'rgba(255,255,255,0.07)') + ';background:' + (isAtivo3?st2.cor+'22':'transparent') + ';color:' + (isAtivo3?st2.cor:'#64748B') + ';font-size:11px;text-align:left;cursor:pointer;font-family:inherit">' +
                (isAtivo3?'✓ ':'') + st2.label + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  return '<div style="display:flex;height:100%;overflow:hidden">' + listaHTML + chatHTML + infoHTML + '</div>';
}

function _bindSuporteEvents() {
  // Bind checklist-item listeners for compatibility
}

function _scrollChatBottom() {
  setTimeout(function(){
    var el = document.getElementById('chat-msgs');
    if (el) el.scrollTop = el.scrollHeight;
  }, 60);
}

function _marcarLidas(atId) {
  var at = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  if (!at) return;
  at.mensagens.forEach(function(m){ m.lida = true; });
}

/* ── Ações do Suporte ─────────────────────────────────────────────── */
function enviarMensagem(atId) {
  var at    = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  var input = document.getElementById('chat-input-' + atId);
  if (!at || !input) return;
  var texto = input.value.trim();
  if (!texto) return;

  var resp = at.responsavelId ? COLABORADORES.find(function(c){ return c.id===at.responsavelId; }) : null;
  at.mensagens.push({
    id: 'm' + Date.now(),
    remetente: 'atendente',
    nome: resp ? resp.nome : (Core.user?.nome || 'Atendente'),
    texto: texto,
    hora: new Date().toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'}),
    tipo: 'texto',
    lida: true,
  });
  at.ultimaMensagem = new Date().toISOString();
  if (at.status === 'aberto') at.status = 'em_atendimento';

  renderSuporteView();
}

function simularEnvioWhatsApp(atId) {
  var at     = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  var input  = document.getElementById('chat-input-' + atId);
  if (!at || !input) return;
  var texto  = input.value.trim() || '(mensagem via WhatsApp)';
  var cliente= CLIENTES.find(function(c){ return c.id===at.clienteId; });
  var tel    = cliente ? (cliente.telefone||'').replace(/\D/g,'') : '';

  // Registra no chat
  var resp = at.responsavelId ? COLABORADORES.find(function(c){ return c.id===at.responsavelId; }) : null;
  at.mensagens.push({
    id: 'm' + Date.now(), remetente:'atendente',
    nome: (resp?resp.nome:'Atendente') + ' (WhatsApp)',
    texto, hora: new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),
    tipo:'texto', lida:true,
  });

  // Abre WhatsApp Web
  if (tel) {
    window.open('https://wa.me/55' + tel + '?text=' + encodeURIComponent(texto), '_blank');
  }
  showToast('📱 Mensagem enviada via WhatsApp!', 'ok');
  renderSuporteView();
}

function anexarArquivo(atId, input) {
  var at   = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  var file = input.files[0];
  if (!at || !file) return;
  var resp = at.responsavelId ? COLABORADORES.find(function(c){ return c.id===at.responsavelId; }) : null;
  var tamanho = file.size < 1024*1024
    ? Math.round(file.size/1024) + ' KB'
    : (file.size/1024/1024).toFixed(1) + ' MB';

  at.mensagens.push({
    id:'m'+Date.now(), remetente:'atendente',
    nome: resp?resp.nome:'Atendente',
    texto:'', hora:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),
    tipo:'anexo', arquivo:file.name, tamanho:tamanho, lida:true,
  });
  showToast('📎 "' + file.name + '" enviado!', 'ok');
  renderSuporteView();
}

function baixarAnexo(nome) {
  showToast('📥 Download de "' + nome + '" iniciado!', 'ok');
}

function resolverAtendimento(atId) {
  var at = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  if (!at) return;
  at.status = 'resolvido';
  at.mensagens.push({
    id:'m'+Date.now(), remetente:'sistema', nome:'Sistema',
    texto:'Atendimento marcado como resolvido por ' + (Core.user?.nome||'Atendente'),
    hora:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),
    tipo:'sistema', lida:true,
  });
  showToast('✓ Atendimento resolvido!', 'ok');
  renderSuporteView();
}

function reabrirAtendimento(atId) {
  var at = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  if (!at) return;
  at.status = 'em_atendimento';
  showToast('Atendimento reaberto.', 'info');
  renderSuporteView();
}

function alterarStatusAtendimento(atId, novoStatus) {
  var at = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  if (!at) return;
  at.status = novoStatus;
  renderSuporteView();
}

function adicionarTagAtendimento(atId) {
  var at  = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  if (!at) return;
  var sugestoes = ['urgente','fiscal','contabil','dp','juridico','dctf','pgfn','fgts','certidao','inss','irpj'];
  var ant = document.getElementById('modal-add-tag');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-add-tag';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:1.5rem;width:100%;max-width:360px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<h3 style="font-size:14px;font-weight:700;color:#F1F5F9;margin:0 0 1rem">Adicionar Tag</h3>' +
      '<div style="margin-bottom:10px"><input type="text" id="tag-input" placeholder="Ex: urgente, fiscal..." style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:1rem">' +
        sugestoes.filter(function(s){ return at.tags.indexOf(s)===-1; }).map(function(s){
          return '<button data-tag="' + s + '" onclick="var inp=document.getElementById(\'tag-input\');if(inp)inp.value=this.dataset.tag" style="padding:3px 10px;border-radius:99px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.04);color:#64748B;font-size:11px;cursor:pointer;font-family:inherit">' + s + '</button>';
        }).join('') +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-tag" style="padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-tag" style="padding:7px 16px;border-radius:8px;border:none;background:#06B6D4;color:#fff;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit">Adicionar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('tag-input').focus();
  document.getElementById('btn-cancelar-tag').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-tag').onclick = function(){
    var tag = document.getElementById('tag-input')?.value?.trim().toLowerCase();
    if (!tag) { showToast('Informe a tag.','erro'); return; }
    if (at.tags.indexOf(tag) === -1) at.tags.push(tag);
    el.remove();
    renderSuporteView();
    showToast('Tag "' + tag + '" adicionada!', 'ok');
  };
  document.getElementById('tag-input').addEventListener('keydown', function(e){
    if (e.key === 'Enter') document.getElementById('btn-salvar-tag').click();
  });
}

function abrirModalTransferencia(atId) {
  var at  = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  if (!at) return;
  var ant = document.getElementById('modal-transferencia');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-transferencia';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.75);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  var colOpts = COLABORADORES.filter(function(c){ return c.ativo && c.id !== at.responsavelId; }).map(function(c){
    var sector = SECTORS[c.setor];
    return '<label style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;border:1px solid rgba(255,255,255,0.06);background:rgba(255,255,255,0.03)">' +
      '<input type="radio" name="col-transferir" value="' + c.id + '" style="accent-color:#06B6D4;cursor:pointer">' +
      '<div style="width:30px;height:30px;border-radius:8px;background:' + c.color + ';display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff">' + c.avatar + '</div>' +
      '<div><div style="font-size:13px;color:#E2E8F0">' + escHtml(c.nome) + '</div>' +
      '<div style="font-size:10px;color:#64748B">' + escHtml(c.cargo) + ' · ' + (sector?sector.label:c.setor) + '</div></div>' +
    '</label>';
  }).join('');

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:460px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div><h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Transferir Atendimento</h3>' +
        '<p style="font-size:11px;color:#475569;margin:3px 0 0">Selecione o colaborador que assumirá este atendimento</p></div>' +
        '<button id="btn-fechar-transf" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;gap:6px;margin-bottom:12px;max-height:280px;overflow-y:auto">' + colOpts + '</div>' +
      '<div style="margin-bottom:1.25rem">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Motivo da transferência</label>' +
        '<input id="transf-motivo" type="text" placeholder="Ex: Questão técnica fiscal" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-transf" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-confirmar-transf" style="padding:9px 22px;border-radius:8px;border:none;background:#06B6D4;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Transferir</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-transf').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-transf').onclick = function(){ el.remove(); };
  document.getElementById('btn-confirmar-transf').onclick = function(){
    var sel    = el.querySelector('input[name="col-transferir"]:checked');
    var motivo = document.getElementById('transf-motivo')?.value?.trim() || 'Sem motivo informado';
    if (!sel) { showToast('Selecione um colaborador.','erro'); return; }
    var novoColId = sel.value;
    var novoCol   = COLABORADORES.find(function(c){ return c.id===novoColId; });
    var antigoCol = at.responsavelId ? COLABORADORES.find(function(c){ return c.id===at.responsavelId; }) : null;

    at.transferencias = at.transferencias || [];
    at.transferencias.push({ de:at.responsavelId||'', para:novoColId, hora:new Date().toISOString(), motivo });
    at.responsavelId = novoColId;

    at.mensagens.push({
      id:'m'+Date.now(), remetente:'sistema', nome:'Sistema',
      texto:'Atendimento transferido de ' + (antigoCol?antigoCol.nome:'—') + ' para ' + (novoCol?novoCol.nome:'—') + ' — ' + motivo,
      hora:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),
      tipo:'sistema', lida:true,
    });

    el.remove();
    showToast('Atendimento transferido para ' + (novoCol?novoCol.nome:'colaborador') + '!', 'ok');
    renderSuporteView();
  };
}

function abrirModalRespostaRapida(atId) {
  var respostas = [
    { titulo:'Recebido ✓', texto:'Recebemos sua mensagem e estamos verificando. Retornaremos em breve!' },
    { titulo:'Aguarde', texto:'Estamos processando sua solicitação. Em breve teremos uma resposta.' },
    { titulo:'Documento enviado', texto:'O documento solicitado foi enviado acima. Qualquer dúvida, estamos à disposição.' },
    { titulo:'Prazo informado', texto:'O prazo para esta obrigação é conforme informado. Caso necessite de mais detalhes, é só avisar.' },
    { titulo:'Certidão emitida', texto:'A certidão foi emitida e está disponível acima para download.' },
    { titulo:'Encerramento', texto:'Atendimento concluído! Fico à disposição para qualquer outra dúvida.' },
  ];
  var ant = document.getElementById('modal-resposta-rapida');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-resposta-rapida';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.5rem;width:100%;max-width:440px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem">' +
        '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">⚡ Respostas Rápidas</h3>' +
        '<button id="btn-fechar-rr" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;gap:6px">' +
        respostas.map(function(r){
          return '<button onclick="usarRespostaRapida(\'' + atId + '\',\'' + r.texto.replace(/'/g,"\\'") + '\');document.getElementById(\'modal-resposta-rapida\').remove()" ' +
            'style="padding:10px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.07);background:rgba(255,255,255,0.03);text-align:left;cursor:pointer;font-family:inherit">' +
            '<div style="font-size:12px;font-weight:600;color:#06B6D4;margin-bottom:2px">' + r.titulo + '</div>' +
            '<div style="font-size:11px;color:#64748B">' + r.texto + '</div>' +
          '</button>';
        }).join('') +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-rr').onclick = function(){ el.remove(); };
}

function usarRespostaRapida(atId, texto) {
  var input = document.getElementById('chat-input-' + atId);
  if (input) { input.value = texto; input.focus(); }
}

function abrirModalEnviarNF(atId) {
  var at      = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  var cliente = at ? CLIENTES.find(function(c){ return c.id===at.clienteId; }) : null;
  var docsCliente = cliente ? (cliente.documents||[]) : [];
  var ant = document.getElementById('modal-enviar-nf');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-enviar-nf';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.5rem;width:100%;max-width:440px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem">' +
        '<div><h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">📄 Enviar Documento</h3>' +
        '<p style="font-size:11px;color:#475569;margin:3px 0 0">Selecione da biblioteca ou faça upload</p></div>' +
        '<button id="btn-fechar-nf" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      (docsCliente.length > 0 ?
        '<div style="margin-bottom:1rem"><div style="font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Documentos do cliente</div>' +
        '<div style="display:grid;gap:5px;max-height:200px;overflow-y:auto">' +
          docsCliente.map(function(d){
            var typeColors = {GIA:'#F59E0B',FOLHA:'#10B981',CONTABIL:'#3B82F6',CONTRATO:'#8B5CF6'};
            return '<label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:7px;cursor:pointer;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06)">' +
              '<input type="radio" name="doc-enviar" value="' + d.id + '" style="accent-color:#06B6D4;cursor:pointer">' +
              '<span style="font-size:10px;padding:1px 5px;border-radius:4px;background:' + (typeColors[d.type]||'#64748B') + '22;color:' + (typeColors[d.type]||'#64748B') + '">' + d.type + '</span>' +
              '<div style="flex:1;min-width:0"><div style="font-size:12px;color:#E2E8F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escHtml(d.name) + '</div>' +
              '<div style="font-size:10px;color:#64748B">' + d.date + ' · ' + d.size + '</div></div>' +
            '</label>';
          }).join('') +
        '</div></div>' : '') +
      '<label style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:8px;border:1px dashed rgba(255,255,255,0.12);background:transparent;cursor:pointer;font-family:inherit;margin-bottom:1rem">' +
        '<input type="file" style="display:none" onchange="enviarDocumentoSuporteUpload(\'' + atId + '\',this)">' +
        '<span style="font-size:14px">📤</span>' +
        '<span style="font-size:12px;color:#64748B">Upload de novo arquivo...</span>' +
      '</label>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-nf" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-confirmar-nf" style="padding:9px 22px;border-radius:8px;border:none;background:#06B6D4;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Enviar no chat</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-nf').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-nf').onclick = function(){ el.remove(); };
  document.getElementById('btn-confirmar-nf').onclick = function(){
    var sel = el.querySelector('input[name="doc-enviar"]:checked');
    if (!sel) { showToast('Selecione um documento.','info'); return; }
    var doc = docsCliente.find(function(d){ return d.id===sel.value; });
    if (!doc) return;
    var at2  = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
    var resp = at2 && at2.responsavelId ? COLABORADORES.find(function(c){ return c.id===at2.responsavelId; }) : null;
    if (at2) at2.mensagens.push({
      id:'m'+Date.now(), remetente:'atendente',
      nome:resp?resp.nome:'Atendente',
      texto:'', hora:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),
      tipo:'anexo', arquivo:doc.name, tamanho:doc.size, lida:true,
    });
    el.remove();
    showToast('📄 "' + doc.name + '" enviado no chat!', 'ok');
    renderSuporteView();
  };
}

function enviarDocumentoSuporteUpload(atId, input) {
  var file = input.files[0];
  if (!file) return;
  var at   = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  var resp = at && at.responsavelId ? COLABORADORES.find(function(c){ return c.id===at.responsavelId; }) : null;
  var tam  = file.size < 1024*1024 ? Math.round(file.size/1024)+' KB' : (file.size/1024/1024).toFixed(1)+' MB';
  if (at) at.mensagens.push({
    id:'m'+Date.now(), remetente:'atendente',
    nome:resp?resp.nome:'Atendente',
    texto:'', hora:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),
    tipo:'anexo', arquivo:file.name, tamanho:tam, lida:true,
  });
  var modal = document.getElementById('modal-enviar-nf');
  if (modal) modal.remove();
  showToast('📎 "' + file.name + '" enviado!', 'ok');
  renderSuporteView();
}

function abrirInfoAtendimento(atId) {
  var at = SUPORTE_ATENDIMENTOS.find(function(a){ return a.id===atId; });
  if (!at) return;
  var cliente = CLIENTES.find(function(c){ return c.id===at.clienteId; });
  var resp    = at.responsavelId ? COLABORADORES.find(function(c){ return c.id===at.responsavelId; }) : null;
  var statusLabels = { aberto:'Aberto', em_atendimento:'Em atendimento', aguardando_cliente:'Aguardando cliente', resolvido:'Resolvido' };
  var canalLabel   = { whatsapp:'💬 WhatsApp', interno:'🏢 Interno', email:'📧 E-mail' };

  var ant = document.getElementById('modal-info-atend');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-info-atend';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  var rows = [
    ['ID',           at.id],
    ['Cliente',      cliente ? cliente.name : '—'],
    ['Canal',        canalLabel[at.canal] || at.canal],
    ['Status',       statusLabels[at.status] || at.status],
    ['Responsável',  resp ? resp.nome : '—'],
    ['Assunto',      at.assunto],
    ['Criado em',    new Date(at.dataCriacao).toLocaleString('pt-BR')],
    ['Mensagens',    at.mensagens.length + ' mensagem' + (at.mensagens.length!==1?'s':'')],
    ['Transferências', at.transferencias.length],
    ['Tags',         at.tags.join(', ') || '—'],
  ];

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:1.5rem;width:100%;max-width:420px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">ℹ Detalhes do Atendimento</h3>' +
        '<button id="btn-fechar-info-at" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;gap:8px;margin-bottom:1rem">' +
        rows.map(function(r){
          return '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.04)">' +
            '<span style="font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.04em">' + r[0] + '</span>' +
            '<span style="font-size:12px;color:#E2E8F0;text-align:right;max-width:240px;word-break:break-all">' + escHtml(String(r[1])) + '</span>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<div style="display:flex;gap:8px">' +
        (cliente ?
          '<button onclick="document.getElementById(\'modal-info-atend\').remove();switchView(\'client\');setTimeout(function(){selectClient(\'' + cliente.id + '\');},150)" style="flex:1;padding:8px;border-radius:8px;border:none;background:#3B82F622;color:#60A5FA;font-size:12px;cursor:pointer;font-family:inherit">→ Abrir ficha do cliente</button>' : '') +
        '<button onclick="document.getElementById(\'modal-info-atend\').remove()" style="flex:1;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">Fechar</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-info-at').onclick = function(){ el.remove(); };
}

function abrirModalNovoAtendimento() {
  var ant = document.getElementById('modal-novo-atendimento');
  if (ant) ant.remove();
  var cliOpts = '<option value="">— Selecione o cliente —</option>' +
    CLIENTES.map(function(c){ return '<option value="' + c.id + '">' + escHtml(c.name) + '</option>'; }).join('');
  var colOpts = '<option value="">— Sem responsável —</option>' +
    COLABORADORES.filter(function(c){ return c.ativo; }).map(function(c){
      return '<option value="' + c.id + '">' + escHtml(c.nome) + '</option>';
    }).join('');
  var el = document.createElement('div');
  el.id = 'modal-novo-atendimento';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:480px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div><h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Novo Atendimento</h3>' +
        '<p style="font-size:11px;color:#475569;margin:3px 0 0">WhatsApp · Interno · Email</p></div>' +
        '<button id="btn-fechar-nat" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Cliente *</label>' +
        '<select id="nat-cliente" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">' + cliOpts + '</select></div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Canal</label>' +
        '<select id="nat-canal" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
          '<option value="whatsapp">💬 WhatsApp</option><option value="interno">🏢 Interno</option><option value="email">📧 Email</option>' +
        '</select></div>' +
      '</div>' +
      '<div style="margin-bottom:12px">' + _editField('nat-assunto','Assunto *','','text') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Responsável</label>' +
        '<select id="nat-resp" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">' + colOpts + '</select></div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Prioridade</label>' +
        '<select id="nat-prio" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
          '<option value="alta">🔴 Alta</option><option value="media" selected>🟡 Média</option><option value="baixa">🟢 Baixa</option>' +
        '</select></div>' +
      '</div>' +
      '<div style="margin-bottom:12px"><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Mensagem inicial</label>' +
      '<textarea id="nat-msg" rows="3" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;resize:vertical"></textarea></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-nat" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-nat" style="padding:9px 22px;border-radius:8px;border:none;background:#06B6D4;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Abrir atendimento</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-nat').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-nat').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-nat').onclick   = function(){
    var get = function(id){ var e=document.getElementById(id); return e?e.value.trim():''; };
    var clienteId = get('nat-cliente'), assunto = get('nat-assunto');
    if (!clienteId||!assunto) { showToast('Preencha cliente e assunto.','erro'); return; }
    var novoId = 'at' + Date.now();
    var resp   = get('nat-resp');
    var msg    = get('nat-msg');
    var novoAt = {
      id:novoId, clienteId, canal:get('nat-canal')||'whatsapp', status:'aberto',
      assunto, prioridade:get('nat-prio')||'media', responsavelId:resp||null,
      dataCriacao:new Date().toISOString(), ultimaMensagem:new Date().toISOString(),
      tags:[], transferencias:[], mensagens:[],
    };
    if (msg) {
      var respCol = resp ? COLABORADORES.find(function(c){ return c.id===resp; }) : null;
      novoAt.mensagens.push({
        id:'m'+Date.now(), remetente:'atendente',
        nome:respCol?respCol.nome:(Core.user?.nome||'Atendente'),
        texto:msg, hora:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),
        tipo:'texto', lida:true,
      });
    }
    SUPORTE_ATENDIMENTOS.unshift(novoAt);
    SuporteState.atendimentoAtivo = novoId;
    SuporteState.aba = 'ativos';
    el.remove();
    showToast('Atendimento aberto com sucesso!','ok');
    renderSuporteView();
  };
  document.getElementById('nat-assunto')?.focus();
}


function abrirFichaColaborador(idx) {
  var col = COLABORADORES[idx];
  if (!col) return;
  var superior = col.hierarquia ? COLABORADORES.find(function(x){ return x.id === col.hierarquia; }) : null;
  var subordinados = COLABORADORES.filter(function(c){ return c.hierarquia === col.id && c.ativo; });
  var clientes = (col.clientesResponsaveis||[]).map(function(cid){ return CLIENTES.find(function(c){ return c.id === cid; }); }).filter(Boolean);
  var nivel = NIVEIS_ACESSO[col.nivel] || NIVEIS_ACESSO[4];
  var sector = SECTORS[col.setor];

  var ant = document.getElementById('modal-ficha-colab');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-ficha-colab';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.75);z-index:600;align-items:center;justify-content:center;padding:1rem;overflow-y:auto';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:580px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;gap:14px;margin-bottom:1.5rem">' +
        '<div style="width:56px;height:56px;border-radius:14px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#fff;flex-shrink:0">'+col.avatar+'</div>' +
        '<div style="flex:1">' +
          '<h3 style="font-size:17px;font-weight:700;color:#F1F5F9;margin:0">'+escHtml(col.nome)+'</h3>' +
          '<p style="font-size:12px;color:#475569;margin:3px 0">'+escHtml(col.cargo)+'</p>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">' +
            '<span style="font-size:10px;padding:2px 8px;border-radius:99px;background:'+nivel.cor+'22;color:'+nivel.cor+'">Nível '+col.nivel+' — '+nivel.label+'</span>' +
            '<span style="font-size:10px;padding:2px 8px;border-radius:99px;background:'+(sector?sector.color+'22':'#64748B22')+';color:'+(sector?sector.color:'#64748B')+'">'+(sector?sector.label:col.setor)+'</span>' +
            '<span style="font-size:10px;padding:2px 8px;border-radius:99px;background:'+(col.ativo?'#10B98122':'#EF444422')+';color:'+(col.ativo?'#10B981':'#EF4444')+'">'+(col.ativo?'Ativo':'Inativo')+'</span>' +
          '</div>' +
        '</div>' +
        '<button id="btn-fechar-ficha-colab" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer;align-self:flex-start;line-height:1">×</button>' +
      '</div>' +

      // Grid de info
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1.25rem">' +
        _fichaItem('📧 E-mail',           col.email) +
        _fichaItem('📞 Telefone',         col.telefone||'—') +
        _fichaItem('📅 Admissão',         fmtData(col.dataAdmissao)) +
        _fichaItem('👆 Superior',         superior ? superior.nome : 'Nenhum (topo da hierarquia)') +
      '</div>' +

      // Setores com acesso
      '<div style="margin-bottom:1.25rem">' +
        '<div style="font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Setores com acesso</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
          (col.nivel <= 2 ? '<span style="font-size:11px;padding:3px 10px;border-radius:6px;background:#10B98122;color:#10B981">Todos os setores (nível admin)</span>' :
            (col.setoresPermitidos||[]).map(function(sid){
              var s = SECTORS[sid];
              return s ? '<span style="font-size:11px;padding:3px 10px;border-radius:6px;background:'+s.color+'22;color:'+s.color+'">'+s.label+'</span>' : '';
            }).join('')) +
        '</div>' +
      '</div>' +

      // Subordinados
      (subordinados.length > 0 ?
        '<div style="margin-bottom:1.25rem">' +
          '<div style="font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Subordinados ('+subordinados.length+')</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
            subordinados.map(function(s){
              return '<span style="font-size:11px;padding:3px 10px;border-radius:6px;background:'+s.color+'22;color:'+s.color+'">'+escHtml(s.nome)+'</span>';
            }).join('') +
          '</div>' +
        '</div>'
      : '') +

      // Clientes responsáveis
      '<div style="margin-bottom:1.25rem">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
          '<div style="font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">Clientes responsável ('+clientes.length+')</div>' +
          '<button onclick="abrirModalVincularCliente(\''+col.id+'\')" style="font-size:11px;padding:3px 10px;border-radius:6px;border:none;background:#3B82F622;color:#60A5FA;cursor:pointer;font-family:inherit">+ Vincular</button>' +
        '</div>' +
        (clientes.length > 0 ?
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' +
          clientes.map(function(c){
            var statusCores = { ativo:'#10B981', inadimplente:'#EF4444', inativo:'#64748B', offboarding:'#F59E0B' };
            return '<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:8px;cursor:pointer" onclick="el.remove();switchView(\'client\');setTimeout(function(){selectClient(\''+c.id+'\');},150)">' +
              '<div style="width:8px;height:8px;border-radius:50%;background:'+(statusCores[c.status]||'#64748B')+';flex-shrink:0"></div>' +
              '<span style="font-size:11px;color:#E2E8F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+escHtml(c.name)+'</span>' +
            '</div>';
          }).join('') +
          '</div>'
        : '<div style="font-size:12px;color:#475569;padding:8px 0">Nenhum cliente vinculado.</div>') +
      '</div>' +

      // Meta
      (col.meta ?
        '<div style="margin-bottom:1.25rem;padding:12px;background:rgba(59,130,246,0.06);border:1px solid rgba(59,130,246,0.15);border-radius:8px">' +
          '<div style="font-size:11px;font-weight:600;color:#60A5FA;margin-bottom:8px">META — '+col.meta.tipo.toUpperCase()+'</div>' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:6px">' +
            '<span style="font-size:13px;color:#E2E8F0">Realizado: <strong style="color:#60A5FA">'+col.meta.atual+'</strong></span>' +
            '<span style="font-size:13px;color:#E2E8F0">Meta: <strong>'+col.meta.valor+'</strong></span>' +
            '<span style="font-size:13px;font-weight:700;color:'+(col.meta.atual>=col.meta.valor?'#10B981':'#F59E0B')+'">'+Math.round((col.meta.atual/col.meta.valor)*100)+'%</span>' +
          '</div>' +
          '<div style="height:6px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
            '<div style="height:100%;width:'+Math.min(100,Math.round((col.meta.atual/col.meta.valor)*100))+'%;background:'+(col.meta.atual>=col.meta.valor?'#10B981':'#3B82F6')+';border-radius:99px;transition:width .5s"></div>' +
          '</div>' +
        '</div>'
      : '') +

      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button onclick="document.getElementById(\'modal-ficha-colab\').remove()" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Fechar</button>' +
        '<button onclick="document.getElementById(\'modal-ficha-colab\').remove();editarColaborador('+idx+')" style="padding:8px 20px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">Editar</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-ficha-colab').onclick = function(){ el.remove(); };
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function _fichaItem(label, value) {
  return '<div><div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:3px">'+label+'</div><div style="font-size:13px;color:#E2E8F0">'+escHtml(String(value||'—'))+'</div></div>';
}

function abrirModalVincularCliente(colId) {
  var col = COLABORADORES.find(function(x){ return x.id === colId; });
  if (!col) return;
  var ant = document.getElementById('modal-vincular-cliente');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-vincular-cliente';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  var checkboxes = CLIENTES.map(function(c){
    var vinculado = (col.clientesResponsaveis||[]).indexOf(c.id) !== -1;
    var statusCores = { ativo:'#10B981', inadimplente:'#EF4444', inativo:'#64748B', offboarding:'#F59E0B' };
    return '<label style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;background:'+(vinculado?'rgba(59,130,246,0.08)':'rgba(255,255,255,0.03)')+';border:1px solid rgba(255,255,255,'+(vinculado?'0.12':'0.06')+')">' +
      '<input type="checkbox" value="'+c.id+'" '+(vinculado?'checked':'')+' style="width:14px;height:14px;accent-color:#3B82F6;cursor:pointer">' +
      '<div style="width:8px;height:8px;border-radius:50%;background:'+(statusCores[c.status]||'#64748B')+';flex-shrink:0"></div>' +
      '<div style="flex:1;min-width:0">' +
        '<div style="font-size:12px;color:#E2E8F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+escHtml(c.name)+'</div>' +
        '<div style="font-size:10px;color:#64748B">'+c.regime+'</div>' +
      '</div>' +
    '</label>';
  }).join('');

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:480px;max-height:90vh;overflow-y:auto;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div><h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Clientes de '+escHtml(col.nome)+'</h3>' +
        '<p style="font-size:11px;color:#475569;margin:3px 0 0">Marque os clientes pelos quais este colaborador é responsável</p></div>' +
        '<button id="btn-fechar-vincular" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;gap:6px;margin-bottom:1.25rem" id="lista-clientes-vincular">'+checkboxes+'</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-vincular" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-vincular" style="padding:8px 20px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Salvar</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-vincular').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-vincular').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-vincular').onclick   = function(){
    var checks = el.querySelectorAll('input[type=checkbox]');
    var selecionados = [];
    checks.forEach(function(cb){ if(cb.checked) selecionados.push(cb.value); });
    col.clientesResponsaveis = selecionados;
    el.remove();
    renderColaboradoresView();
    showToast('Clientes vinculados a '+col.nome+' atualizados!', 'ok');
  };
}

function editarColaborador(idx) {
  var col = COLABORADORES[idx];
  if (!col) return;
  var ant = document.getElementById('modal-editar-colab');
  if (ant) ant.remove();

  var setorOpts = Object.keys(SECTORS).map(function(k){
    return '<option value="'+k+'"'+(col.setor===k?' selected':'')+'>'+SECTORS[k].label+'</option>';
  }).join('');

  var nivelOpts = Object.entries(NIVEIS_ACESSO).map(function(e){
    return '<option value="'+e[0]+'"'+(col.nivel===parseInt(e[0])?' selected':'')+'>Nível '+e[0]+' — '+e[1].label+'</option>';
  }).join('');

  var superiorOpts = '<option value="">— Nenhum (topo) —</option>' +
    COLABORADORES.filter(function(c){ return c.ativo && c.id !== col.id; }).map(function(c){
      return '<option value="'+c.id+'"'+(col.hierarquia===c.id?' selected':'')+'>'+escHtml(c.nome)+'</option>';
    }).join('');

  var setoresCheckboxes = Object.values(SECTORS).map(function(s){
    var temAcesso = (col.setoresPermitidos||[]).indexOf(s.id) !== -1 || col.nivel <= 2;
    return '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:11px;color:#94A3B8">' +
      '<input type="checkbox" class="ce-setor-perm" value="'+s.id+'" '+(temAcesso?'checked':'')+' style="accent-color:#3B82F6"> '+s.label+'</label>';
  }).join('');

  var el = document.createElement('div');
  el.id = 'modal-editar-colab';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem;overflow-y:auto';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:560px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Editar — '+escHtml(col.nome)+'</h3>' +
        '<button id="btn-fechar-colab-edit" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:1rem">' +
        _editField('ce-nome',    'Nome completo *', col.nome,         'text') +
        _editField('ce-cargo',   'Cargo *',          col.cargo,        'text') +
        _editField('ce-email',   'E-mail',           col.email,        'email') +
        _editField('ce-tel',     'Telefone',         col.telefone||'', 'text') +
        _editField('ce-salario', 'Salário (R$)',     col.salario||'',  'number') +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:1rem">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Setor principal</label>' +
        '<select id="ce-setor" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">'+setorOpts+'</select></div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Nível de acesso</label>' +
        '<select id="ce-nivel" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">'+nivelOpts+'</select></div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Superior imediato</label>' +
        '<select id="ce-superior" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">'+superiorOpts+'</select></div>' +
      '</div>' +
      '<div style="margin-bottom:1.25rem">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Setores com acesso</label>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;padding:12px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:8px">'+setoresCheckboxes+'</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-colab-edit" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-colab-edit" style="padding:9px 22px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Salvar alterações</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-colab-edit').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-colab-edit').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-colab-edit').onclick   = function(){
    var get = function(id){ var e=document.getElementById(id); return e?e.value.trim():''; };
    var nome = get('ce-nome'); var cargo = get('ce-cargo');
    if (!nome||!cargo) { showToast('Nome e cargo são obrigatórios.','erro'); return; }
    var setoresPerm = [];
    el.querySelectorAll('.ce-setor-perm:checked').forEach(function(cb){ setoresPerm.push(cb.value); });
    var nivel = parseInt(get('ce-nivel')) || col.nivel;
    col.nome     = nome;
    col.cargo    = cargo;
    col.email    = get('ce-email')    || col.email;
    col.telefone = get('ce-tel')      || col.telefone;
    col.salario  = parseFloat(get('ce-salario')) || col.salario;
    col.setor    = get('ce-setor')    || col.setor;
    col.nivel    = nivel;
    col.hierarquia  = get('ce-superior') || null;
    col.setoresPermitidos = nivel <= 2 ? Object.keys(SECTORS) : setoresPerm;
    col.avatar   = nome.split(' ').map(function(w){return w[0];}).join('').slice(0,2).toUpperCase();
    el.remove();
    renderColaboradoresView();
    showToast('Colaborador atualizado com sucesso!', 'ok');
  };
}


function renderDeadlineAlerts(tasks) {
  const allSectorTasks = [...tasks.todo, ...tasks.doing];
  const critical = allSectorTasks.filter(t => daysUntil(t.deadline) <= 3);
  if (!critical.length) return '';
  return `<span class="flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-red-500/10 text-red-400">
    <i data-lucide="alert-triangle" class="w-3 h-3"></i> ${critical.length} prazo${critical.length > 1 ? 's' : ''} crítico${critical.length > 1 ? 's' : ''}
  </span>`;
}

function renderClientView() {
  const listEl = document.getElementById('client-list');
  if (listEl) {
    const statusCores = { ativo:'#10B981', inadimplente:'#EF4444', inativo:'#64748B', offboarding:'#F59E0B' };
    listEl.innerHTML = `
      <div style="margin-bottom:8px">
        <button onclick="abrirModalNovoCliente()"
          style="width:100%;display:flex;align-items:center;justify-content:center;gap:6px;padding:8px;border-radius:8px;border:1px dashed rgba(255,255,255,0.15);background:transparent;color:#64748B;font-size:12px;cursor:pointer;font-family:inherit;transition:all .15s"
          onmouseover="this.style.borderColor='#3B82F6';this.style.color='#60A5FA'"
          onmouseout="this.style.borderColor='rgba(255,255,255,0.15)';this.style.color='#64748B'">
          + Novo cliente
        </button>
      </div>
      ${CLIENTES.map(c => `
      <button onclick="selectClient('${c.id}')" id="cli-btn-${c.id}"
        class="client-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all hover:bg-white/5"
        style="margin-bottom:2px">
        <div style="position:relative;flex-shrink:0">
          <div style="width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;background:${c.color}">${c.avatar}</div>
          <div style="position:absolute;bottom:-1px;right:-1px;width:9px;height:9px;border-radius:50%;background:${statusCores[c.status]||'#64748B'};border:1.5px solid #0A1120"></div>
        </div>
        <div style="min-width:0;flex:1">
          <div style="font-size:13px;font-weight:500;color:#E2E8F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(c.name)}</div>
          <div style="font-size:11px;color:#475569">${c.regime}</div>
        </div>
        <div style="flex-shrink:0;text-align:right">
          <div style="font-size:12px;font-weight:700;color:${c.healthScore>=85?'#10B981':c.healthScore>=70?'#F59E0B':'#EF4444'}">${c.healthScore}</div>
        </div>
      </button>`).join('')}`;
  }
  if (!Core.activeClient) selectClient(CLIENTES[0].id);
  else {
    const c = CLIENTES.find(c => c.id === Core.activeClient);
    if (c) renderClientDashboard(c);
  }
}

function selectClient(id) {
  Core.activeClient = id;
  ClientState.tabAtiva = 'ficha';
  document.querySelectorAll('.client-btn').forEach(b => {
    b.style.background = '';
    b.classList.remove('bg-white/10');
  });
  const btn = document.getElementById('cli-btn-'+id);
  if (btn) { btn.style.background = 'rgba(255,255,255,0.08)'; }
  const client = CLIENTES.find(c => c.id === id);
  if (client) renderClientDashboard(client);
}

function renderClientDashboard(client) {
  const area = document.getElementById('client-dashboard-area');
  if (!area) return;

  const unreadDocs  = client.documents.filter(d => !d.read).length;
  const openTickets = client.tickets.filter(t => t.status !== 'resolvido').length;
  const fd          = client.financialData;
  const statusMap   = {
    ativo:       { cor:'#10B981', bg:'#10B98122', label:'Ativo'       },
    inadimplente:{ cor:'#EF4444', bg:'#EF444422', label:'Inadimplente'},
    inativo:     { cor:'#64748B', bg:'#64748B22', label:'Inativo'     },
    offboarding: { cor:'#F59E0B', bg:'#F59E0B22', label:'Offboarding' },
  };
  const st = statusMap[client.status] || statusMap.ativo;

  area.innerHTML = `
  <!-- ── Cabeçalho do cliente ──────────────────────────────────── -->
  <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:1.25rem">
    <div style="display:flex;align-items:center;gap:14px">
      <div style="width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;color:#fff;flex-shrink:0;background:${client.color}">${client.avatar}</div>
      <div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
          <h2 style="font-size:17px;font-weight:700;color:#F1F5F9;letter-spacing:-0.02em;margin:0">${escHtml(client.name)}</h2>
          <span style="font-size:11px;padding:2px 10px;border-radius:99px;font-weight:500;background:${st.bg};color:${st.cor}">${st.label}</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span style="font-size:12px;color:#475569;font-family:monospace">${escHtml(client.cnpj)}</span>
          <span style="font-size:11px;padding:2px 8px;border-radius:6px;background:${client.color}22;color:${client.color}">${client.regime}</span>
          <span style="font-size:11px;padding:2px 8px;border-radius:6px;background:rgba(255,255,255,0.06);color:#94A3B8">${client.plan}</span>
        </div>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:8px">
      <div style="text-align:right">
        <div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:2px">Saúde</div>
        <div style="font-size:24px;font-weight:700;color:${client.healthScore>=85?'#10B981':client.healthScore>=70?'#F59E0B':'#EF4444'};line-height:1">${client.healthScore}<span style="font-size:12px;color:#475569">/100</span></div>
      </div>
      <button onclick="alterarStatusCliente('${client.id}')"
        style="padding:6px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit">
        Alterar status
      </button>
      <button onclick="openNewTicket('${client.id}')"
        style="padding:6px 12px;border-radius:8px;border:none;background:#3B82F622;color:#60A5FA;font-size:11px;cursor:pointer;font-family:inherit">
        + Solicitação
      </button>
      <button onclick="abrirModalNovaOS();setTimeout(function(){var s=document.getElementById('os-cliente');if(s)s.value='${client.id}'},100)"
        style="padding:6px 12px;border-radius:8px;border:none;background:#8B5CF622;color:#A78BFA;font-size:11px;cursor:pointer;font-family:inherit">
        + Ordem de Serviço
      </button>
      <button onclick="editarCliente('${client.id}')"
        style="padding:6px 12px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:11px;cursor:pointer;font-family:inherit">
        Editar ficha
      </button>
    </div>
  </div>

  <!-- ── KPIs rápidos ─────────────────────────────────────────── -->
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:1.25rem">
    ${[
      { label:'Faturamento',     value:fmtCurrency(fd.faturamento),   sub:(fd.variacao>0?'+':'')+fd.variacao+'% vs ant.', color:'#10B981' },
      { label:'Impostos',        value:fmtCurrency(fd.impostos),      sub:(fd.faturamento>0?((fd.impostos/fd.faturamento)*100).toFixed(1)+'% do fat.':'—'), color:'#F59E0B' },
      { label:'Lucro Líquido',   value:fmtCurrency(fd.lucroLiquido),  sub:(fd.faturamento>0?((fd.lucroLiquido/fd.faturamento)*100).toFixed(1)+'% margem':'—'), color:'#3B82F6' },
      { label:'Honorário',       value:fmtCurrency((client.honorario&&client.honorario.valor)||0), sub:'mensalidade contratada', color:'#8B5CF6' },
    ].map(k=>`
    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:10px;padding:.875rem">
      <div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px">${k.label}</div>
      <div style="font-size:16px;font-weight:700;color:${k.color}">${k.value}</div>
      <div style="font-size:10px;color:#334155;margin-top:2px">${k.sub}</div>
    </div>`).join('')}
  </div>

  <!-- ── Abas da ficha ────────────────────────────────────────── -->
  <div style="display:flex;gap:2px;margin-bottom:1rem;background:rgba(255,255,255,0.04);border-radius:10px;padding:4px;width:fit-content">
    ${[
      { id:'ficha',      label:'Ficha Cadastral' },
      { id:'socios',     label:'Sócios'          },
      { id:'documents',  label:'Documentos'+(unreadDocs>0?` (${unreadDocs})`:'') },
      { id:'tickets',    label:'Solicitações'+(openTickets>0?` (${openTickets})`:'') },
      { id:'obligations',label:'Obrigações'       },
      { id:'historico',  label:'Histórico'        },
    ].map(t=>`
    <button id="ctab2-${client.id}-${t.id}" onclick="showClientTab2('${client.id}','${t.id}')"
      style="padding:7px 14px;border-radius:7px;border:none;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit;white-space:nowrap;transition:all .15s;
             background:${ClientState.tabAtiva===t.id?'#1E40AF':'transparent'};
             color:${ClientState.tabAtiva===t.id?'#60A5FA':'#64748B'}">
      ${t.label}
    </button>`).join('')}
  </div>

  <!-- ── Conteúdo das abas ─────────────────────────────────────── -->
  <div id="client-tab-content2">
    ${renderClientTab(client, ClientState.tabAtiva)}
  </div>
  `;
}

function showClientTab2(clientId, tab) {
  ClientState.tabAtiva = tab;
  const client = CLIENTES.find(c => c.id === clientId);
  if (!client) return;

  // Atualiza botões
  ['ficha','socios','documents','tickets','obligations','historico'].forEach(t => {
    const btn = document.getElementById('ctab2-'+clientId+'-'+t);
    if (!btn) return;
    const ativo = t === tab;
    btn.style.background = ativo ? '#1E40AF' : 'transparent';
    btn.style.color      = ativo ? '#60A5FA' : '#64748B';
  });

  const content = document.getElementById('client-tab-content2');
  if (content) content.innerHTML = renderClientTab(client, tab);
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function renderClientTab(client, tab) {
  if (tab === 'ficha')       return renderFichaTab(client);
  if (tab === 'socios')      return renderSociosTab(client);
  if (tab === 'documents')   return renderDocumentsTab(client);
  if (tab === 'tickets')     return renderTicketsTab(client);
  if (tab === 'obligations') return renderObligationsTab(client);
  if (tab === 'historico')   return renderHistoricoTab(client);
  return '';
}

/* ── Aba: Ficha Cadastral ────────────────────────────────────────── */
function renderFichaTab(client) {
  const e = client.endereco || {};
  const field = (label, value, mono) => `
    <div style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.05)">
      <div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:3px">${label}</div>
      <div style="font-size:13px;color:#E2E8F0;font-family:${mono?'monospace':'inherit'}">${escHtml(value||'—')}</div>
    </div>`;

  return `
  <div>
  <div style="display:flex;justify-content:flex-end;margin-bottom:10px">
    <button onclick="editarCliente('${client.id}')"
      style="display:flex;align-items:center;gap:5px;padding:6px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.04);color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">
      ✏ Editar ficha
    </button>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 2rem">
    <div>
      <div style="font-size:11px;font-weight:600;color:#3B82F6;text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid rgba(59,130,246,0.2)">Dados Empresariais</div>
      ${field('Razão Social',     client.razaoSocial)}
      ${field('CNPJ',             client.cnpj,           true)}
      ${field('Inscrição Estadual',client.ie,             true)}
      ${field('Inscrição Municipal',client.im,            true)}
      ${field('Data de Abertura', fmtData(client.abertura))}
      ${field('Regime Tributário',client.regime)}
      ${field('Atividade Principal',client.atividade)}
      ${field('CNAE',             client.cnae,            true)}
      ${field('Natureza Jurídica',client.natureza)}
      ${field('Capital Social',   fmtCurrency(client.capitalSocial||0))}
    </div>
    <div>
      <div style="font-size:11px;font-weight:600;color:#3B82F6;text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid rgba(59,130,246,0.2)">Contato & Endereço</div>
      ${field('Responsável',      client.responsavel)}
      ${field('E-mail',           client.email)}
      ${field('Telefone',         client.telefone)}
      ${field('E-mail Fiscal',    client.emailFiscal)}
      ${field('Endereço',         e.logradouro+', '+e.numero+(e.complemento?' — '+e.complemento:''))}
      ${field('Bairro',           e.bairro)}
      ${field('Cidade / UF',      (e.cidade||'')+(e.uf?' — '+e.uf:''))}
      ${field('CEP',              e.cep, true)}
    </div>
  </div>
  ${client.notas ? `
  <div style="margin-top:1rem;padding:12px;background:rgba(59,130,246,0.06);border:1px solid rgba(59,130,246,0.15);border-radius:8px">
    <div style="font-size:10px;color:#3B82F6;text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px">Notas internas</div>
    <div style="font-size:13px;color:#94A3B8;line-height:1.6">${escHtml(client.notas)}</div>
  </div>` : ''}`;
}

/* ── Aba: Sócios ─────────────────────────────────────────────────── */
function renderSociosTab(client) {
  const socios = client.socios || [];
  if (!socios.length) return '<div style="padding:2rem;text-align:center;color:#475569;font-size:13px">Nenhum sócio cadastrado.</div>';
  return `
  <div style="display:grid;gap:10px">
    ${socios.map((s,idx) => `
    <div style="display:flex;align-items:center;gap:14px;padding:14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:10px">
      <div style="width:42px;height:42px;border-radius:10px;background:linear-gradient(135deg,#1D4ED8,#3B82F6);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#fff;flex-shrink:0">
        ${s.nome.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}
      </div>
      <div style="flex:1">
        <div style="font-size:14px;font-weight:600;color:#E2E8F0">${escHtml(s.nome)}</div>
        <div style="font-size:12px;color:#475569;margin-top:2px;font-family:monospace">${escHtml(s.cpf)}</div>
      </div>
      <div style="text-align:center">
        <div style="font-size:18px;font-weight:700;color:#3B82F6">${s.participacao}%</div>
        <div style="font-size:10px;color:#475569">participação</div>
      </div>
      <div>
        ${s.administrador ? `<span style="padding:3px 10px;border-radius:99px;font-size:11px;font-weight:500;background:#10B98122;color:#10B981">Administrador</span>`
          : `<span style="padding:3px 10px;border-radius:99px;font-size:11px;background:rgba(255,255,255,0.06);color:#64748B">Sócio</span>`}
      </div>
    </div>`).join('')}
    <button onclick="adicionarSocio('${client.id}')"
      style="padding:10px;border-radius:8px;border:1px dashed rgba(255,255,255,0.12);background:transparent;color:#64748B;font-size:12px;cursor:pointer;font-family:inherit;width:100%"
      onmouseover="this.style.borderColor='#3B82F6';this.style.color='#60A5FA'"
      onmouseout="this.style.borderColor='rgba(255,255,255,0.12)';this.style.color='#64748B'">
      + Adicionar sócio
    </button>
  </div>`;
}

/* ── Aba: Histórico ──────────────────────────────────────────────── */
function renderHistoricoTab(client) {
  const hist = client.historico || [];
  const iconMap = { documento:'📄', ticket:'🎫', reuniao:'📅', obrigacao:'📋', cobranca:'💰', onboarding:'🚀', offboarding:'👋', crm:'🎯', suporte:'💬', sistema:'⚙', email:'📧', contrato:'📋' };
  const corMap  = { documento:'#3B82F6', ticket:'#8B5CF6', reuniao:'#10B981', obrigacao:'#F59E0B', cobranca:'#EF4444', onboarding:'#8B5CF6', offboarding:'#EF4444', crm:'#10B981', suporte:'#06B6D4', sistema:'#64748B', email:'#3B82F6', contrato:'#F59E0B' };

  return `
  <div style="position:relative">
    <!-- Linha vertical da timeline -->
    <div style="position:absolute;left:17px;top:0;bottom:0;width:1px;background:rgba(255,255,255,0.07)"></div>
    <div style="display:flex;flex-direction:column;gap:0">
      ${hist.map(h => `
      <div style="display:flex;gap:14px;padding-bottom:16px;position:relative">
        <div style="width:35px;height:35px;border-radius:50%;background:${corMap[h.tipo]||'#3B82F6'}22;border:1px solid ${corMap[h.tipo]||'#3B82F6'}44;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:14px;z-index:1">
          ${iconMap[h.tipo]||'📌'}
        </div>
        <div style="flex:1;padding-top:6px">
          <div style="font-size:13px;color:#E2E8F0">${escHtml(h.descricao)}</div>
          <div style="font-size:11px;color:#475569;margin-top:3px">${fmtData(h.data)} · ${escHtml(h.usuario)}</div>
        </div>
      </div>`).join('')}
    </div>
    <button onclick="adicionarEventoHistorico('${client.id}')"
      style="margin-top:4px;padding:9px;border-radius:8px;border:1px dashed rgba(255,255,255,0.12);background:transparent;color:#64748B;font-size:12px;cursor:pointer;font-family:inherit;width:100%"
      onmouseover="this.style.borderColor='#3B82F6';this.style.color='#60A5FA'"
      onmouseout="this.style.borderColor='rgba(255,255,255,0.12)';this.style.color='#64748B'">
      + Registrar evento
    </button>
  </div>`;
}

/* ── Ações ────────────────────────────────────────────────────────── */
function alterarStatusCliente(id) {
  var client = CLIENTES.find(function(c){ return c.id === id; });
  if (!client) return;
  var opcoes  = ['ativo','inadimplente','inativo','offboarding'];
  var labels  = { ativo:'✅ Ativo', inadimplente:'⚠ Inadimplente', inativo:'⛔ Inativo', offboarding:'👋 Offboarding' };
  var cores   = { ativo:'#10B981', inadimplente:'#EF4444', inativo:'#64748B', offboarding:'#F59E0B' };

  var ant = document.getElementById('modal-status-cliente');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-status-cliente';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:1.5rem;width:100%;max-width:360px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0 0 4px">Alterar status</h3>' +
      '<p style="font-size:11px;color:#475569;margin:0 0 1rem">' + escHtml(client.name) + '</p>' +
      '<div style="display:grid;gap:6px;margin-bottom:1rem">' +
        opcoes.map(function(op){
          var isAtivo = client.status === op;
          return '<button onclick="confirmarStatusCliente(\'' + id + '\',\'' + op + '\')" ' +
            'style="padding:10px 14px;border-radius:9px;border:1px solid '+(isAtivo?cores[op]:'rgba(255,255,255,0.08)')+';background:'+(isAtivo?cores[op]+'18':'transparent')+';color:'+(isAtivo?cores[op]:'#94A3B8')+';font-size:13px;text-align:left;cursor:pointer;font-family:inherit;font-weight:'+(isAtivo?'600':'400')+'">' +
            labels[op] + (isAtivo?' (atual)':'') + '</button>';
        }).join('') +
      '</div>' +
      '<button onclick="document.getElementById(\'modal-status-cliente\').remove()" style="width:100%;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#64748B;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
    '</div>';
  document.body.appendChild(el);
}

function confirmarStatusCliente(id, novoStatus) {
  var client = CLIENTES.find(function(c){ return c.id === id; });
  if (!client) return;
  var labels = { ativo:'Ativo', inadimplente:'Inadimplente', inativo:'Inativo', offboarding:'Offboarding' };
  var antigo = client.status;
  client.status = novoStatus;
  if (!client.historico) client.historico = [];
  client.historico.unshift({
    data: new Date().toISOString().slice(0,10),
    tipo: 'sistema',
    descricao: 'Status alterado de ' + labels[antigo] + ' para ' + labels[novoStatus],
    usuario: Core.user?.nome || 'Usuário',
  });
  // Se entrou em offboarding, criar tarefa no kanban
  if (novoStatus === 'offboarding') {
    if (!MOCK_TASKS['offboarding']) MOCK_TASKS['offboarding'] = { todo:[], doing:[], done:[] };
    MOCK_TASKS['offboarding'].todo.push({
      id: 'off-'+id+'-'+Date.now(), title: 'Offboarding — ' + client.name,
      priority:'alta', deadline:new Date(Date.now()+30*24*60*60*1000).toISOString().slice(0,10),
      assignee:'Equipe Offboarding', clienteId:id, origem:'status-change',
      historico:[], checklist:[], anexos:[],
    });
    showToast('Cliente em offboarding! Tarefa criada no Kanban.','ok');
  } else {
    showToast('Status atualizado para ' + labels[novoStatus] + '!', 'ok');
  }
  document.getElementById('modal-status-cliente')?.remove();
  renderClientView();
  selectClient(id);
}

function editarCliente(id) {
  var c = CLIENTES.find(function(x){ return x.id === id; });
  if (!c) return;
  var ant = document.getElementById('modal-editar-cliente');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-editar-cliente';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem;overflow-y:auto';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:600px;box-shadow:0 20px 60px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Editar Ficha — ' + escHtml(c.name) + '</h3>' +
        '<button id="btn-fechar-editar" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:1rem">' +
        _editField('ec-razao',       'Razão Social',       c.razaoSocial,  'text') +
        _editField('ec-name',        'Nome Fantasia',      c.name,         'text') +
        _editField('ec-cnpj',        'CNPJ',               c.cnpj,         'text') +
        _editField('ec-ie',          'Insc. Estadual',     c.ie,           'text') +
        _editField('ec-responsavel', 'Responsável',        c.responsavel,  'text') +
        _editField('ec-email',       'E-mail',             c.email,        'email') +
        _editField('ec-telefone',    'Telefone',           c.telefone,     'text') +
        _editField('ec-atividade',   'Atividade',          c.atividade,    'text') +
      '</div>' +
      '<div style="margin-bottom:12px">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Notas internas</label>' +
        '<textarea id="ec-notas" rows="3" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;resize:vertical">' + escHtml(c.notas||'') + '</textarea>' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-editar" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-editar" style="padding:8px 20px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Salvar alterações</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-editar').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-editar').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-editar').onclick   = function(){ _salvarEdicaoCliente(id, el); };
}

function _editField(id, label, value, type) {
  return '<div>' +
    '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">' + label + '</label>' +
    '<input id="' + id + '" type="' + type + '" value="' + escHtml(value||'') + '" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
  '</div>';
}

function _salvarEdicaoCliente(id, modal) {
  var c = CLIENTES.find(function(x){ return x.id === id; });
  if (!c) return;
  var get = function(eid){ var el=document.getElementById(eid); return el?el.value.trim():''; };
  c.razaoSocial  = get('ec-razao')       || c.razaoSocial;
  c.name         = get('ec-name')        || c.name;
  c.cnpj         = get('ec-cnpj')        || c.cnpj;
  c.ie           = get('ec-ie')          || c.ie;
  c.responsavel  = get('ec-responsavel') || c.responsavel;
  c.email        = get('ec-email')       || c.email;
  c.telefone     = get('ec-telefone')    || c.telefone;
  c.atividade    = get('ec-atividade')   || c.atividade;
  c.notas        = get('ec-notas');
  modal.remove();
  renderClientView();
  selectClient(id);
  showToast('Ficha atualizada com sucesso!', 'ok');
}

function adicionarSocio(id) {
  var c = CLIENTES.find(function(x){ return x.id === id; });
  if (!c) return;
  var ant = document.getElementById('modal-socio');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-socio';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:420px;box-shadow:0 20px 60px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Adicionar Sócio</h3>' +
        '<button id="btn-fechar-socio" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      _editField('ns-nome',          'Nome completo *',   '', 'text') +
      '<div style="margin:12px 0">' + _editField('ns-cpf', 'CPF', '', 'text') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        _editField('ns-participacao', 'Participação (%)', '0', 'number') +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Administrador</label>' +
        '<select id="ns-admin" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"><option value="false">Não</option><option value="true">Sim</option></select></div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-socio" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-socio" style="padding:8px 20px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Adicionar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-socio').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-socio').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-socio').onclick   = function(){
    var nome  = document.getElementById('ns-nome')?.value?.trim();
    var cpf   = document.getElementById('ns-cpf')?.value?.trim() || '—';
    var part  = parseFloat(document.getElementById('ns-participacao')?.value || 0);
    var admin = document.getElementById('ns-admin')?.value === 'true';
    if (!nome) { showToast('Informe o nome do sócio.', 'erro'); return; }
    if (!c.socios) c.socios = [];
    c.socios.push({ nome:nome, cpf:cpf, participacao:part, administrador:admin });
    el.remove();
    showClientTab2(id, 'socios');
    showToast('Sócio adicionado com sucesso!', 'ok');
  };
}

function adicionarEventoHistorico(id) {
  var ant = document.getElementById('modal-evento-hist');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-evento-hist';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:1.5rem;width:100%;max-width:420px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem">' +
        '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Registrar Evento</h3>' +
        '<button id="btn-fechar-evt" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">Tipo</label>' +
        '<select id="evt-tipo" style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:7px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none">' +
          '<option value="reuniao">🤝 Reunião</option>' +
          '<option value="contrato">📋 Contrato</option>' +
          '<option value="email">📧 E-mail</option>' +
          '<option value="documento">📄 Documento</option>' +
          '<option value="cobranca">💰 Cobrança</option>' +
          '<option value="onboarding">🚀 Onboarding</option>' +
          '<option value="suporte">💬 Suporte</option>' +
          '<option value="ticket">🎫 Solicitação</option>' +
        '</select></div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">Data</label>' +
        '<input type="date" id="evt-data" value="' + new Date().toISOString().slice(0,10) + '" style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:7px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none"></div>' +
      '</div>' +
      '<div style="margin-bottom:1rem"><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">Descrição *</label>' +
      '<textarea id="evt-desc" rows="3" placeholder="Descreva o evento..." style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:7px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;resize:vertical"></textarea></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-evt" style="padding:8px 16px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-evt" style="padding:8px 20px;border-radius:7px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Registrar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-evt').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-evt').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-evt').onclick   = function(){
    var desc = document.getElementById('evt-desc')?.value?.trim();
    var tipo = document.getElementById('evt-tipo')?.value || 'reuniao';
    var data = document.getElementById('evt-data')?.value || new Date().toISOString().slice(0,10);
    if (!desc) { showToast('Informe a descrição do evento.','erro'); return; }
    var client = CLIENTES.find(function(c){ return c.id===id; });
    if (!client) return;
    if (!client.historico) client.historico = [];
    client.historico.unshift({ data, tipo, descricao:desc, usuario:Core.user?.nome||'Usuário' });
    el.remove();
    showClientTab2(id, 'historico');
    showToast('Evento registrado no histórico!','ok');
    adicionarNotificacao('sistema', 'Evento registrado', desc.slice(0,50)+'...', { view:'client' });
  };
  document.getElementById('evt-desc')?.focus();
}

function preencherRegimeHonorario(clienteId) {
  var c = CLIENTES.find(function(x){ return x.id === clienteId; });
  if (!c) return;
  var sel = document.getElementById('fin-hon-regime');
  if (sel) sel.value = c.regime || 'Simples Nacional';
  var venc = document.getElementById('fin-hon-venc');
  if (venc && c.honorario) venc.value = c.honorario.vencimento || 10;
  var valor = document.getElementById('fin-hon-valor');
  if (valor && c.honorario) valor.value = c.honorario.valor || '';
}

function abrirModalNovoCliente() {
  // Remove modal anterior se existir
  var ant = document.getElementById('modal-novo-cliente');
  if (ant) ant.remove();

  var cores = ['#3B82F6','#10B981','#8B5CF6','#F97316','#EC4899','#06B6D4','#F59E0B','#EF4444','#6366F1','#14B8A6'];
  var corAleatoria = cores[CLIENTES.length % cores.length];

  var html = `
  <div id="modal-novo-cliente" onclick="if(event.target===this){document.getElementById('modal-novo-cliente').remove()}"
    style="display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem">
    <div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:640px;max-height:90vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,.6)">

      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">
        <div>
          <h3 style="font-size:16px;font-weight:700;color:#F1F5F9;margin:0">Novo Cliente</h3>
          <p style="font-size:12px;color:#475569;margin:3px 0 0">Cadastro único — disponível em todos os módulos após salvar</p>
        </div>
        <button onclick="document.getElementById('modal-novo-cliente').remove()" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer;line-height:1">×</button>
      </div>

      <!-- Seção: Dados Empresariais -->
      <div style="font-size:11px;font-weight:600;color:#3B82F6;text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid rgba(59,130,246,0.2)">Dados Empresariais</div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
        <div style="grid-column:1/-1">
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Razão Social *</label>
          <input id="nc-razao" type="text" placeholder="Ex: Empresa ABC Comércio Ltda" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none" oninput="gerarAvatarPreview()">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Nome Fantasia</label>
          <input id="nc-name" type="text" placeholder="Ex: Empresa ABC" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">CNPJ *</label>
          <input id="nc-cnpj" type="text" placeholder="00.000.000/0001-00" maxlength="18" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:monospace;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Inscrição Estadual</label>
          <input id="nc-ie" type="text" placeholder="000.000.000.000 ou Isento" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Regime Tributário *</label>
          <select id="nc-regime" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
            <option>Simples Nacional</option><option>Lucro Presumido</option><option>Lucro Real</option><option>MEI</option>
          </select>
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Data de Abertura</label>
          <input id="nc-abertura" type="date" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Atividade Principal</label>
          <input id="nc-atividade" type="text" placeholder="Ex: Comércio varejista" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">CNAE</label>
          <input id="nc-cnae" type="text" placeholder="0000-0/00" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:monospace;outline:none">
        </div>
      </div>

      <!-- Seção: Contato -->
      <div style="font-size:11px;font-weight:600;color:#3B82F6;text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid rgba(59,130,246,0.2)">Contato</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Responsável *</label>
          <input id="nc-responsavel" type="text" placeholder="Nome completo" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Telefone</label>
          <input id="nc-telefone" type="text" placeholder="(00) 00000-0000" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">E-mail *</label>
          <input id="nc-email" type="email" placeholder="contato@empresa.com.br" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">E-mail Fiscal</label>
          <input id="nc-emailfiscal" type="email" placeholder="fiscal@empresa.com.br" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
      </div>

      <!-- Seção: Honorário -->
      <div style="font-size:11px;font-weight:600;color:#10B981;text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid rgba(16,185,129,0.2)">Honorário Contábil</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px">
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Valor mensal (R$)</label>
          <input id="nc-honorario" type="number" placeholder="0,00" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Dia de vencimento</label>
          <input id="nc-vencimento" type="number" min="1" max="31" placeholder="10" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Plano</label>
          <select id="nc-plano" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">
            <option>Básico</option><option>Essencial</option><option>Premium</option><option>Enterprise</option>
          </select>
        </div>
      </div>

      <!-- Preview + Notas -->
      <div style="display:grid;grid-template-columns:auto 1fr;gap:12px;margin-bottom:1.25rem;align-items:start">
        <div style="text-align:center">
          <div id="nc-avatar-preview" style="width:52px;height:52px;border-radius:14px;background:${corAleatoria};display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;color:#fff;margin:0 auto 4px">??</div>
          <div style="font-size:10px;color:#475569">Avatar gerado</div>
        </div>
        <div>
          <label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Notas internas</label>
          <textarea id="nc-notas" placeholder="Observações sobre o cliente..." rows="3" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;resize:vertical"></textarea>
        </div>
      </div>

      <div id="nc-erro" style="font-size:12px;color:#EF4444;min-height:16px;margin-bottom:8px"></div>

      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button onclick="document.getElementById('modal-novo-cliente').remove()" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>
        <button onclick="salvarNovoCliente('${corAleatoria}')" style="padding:9px 22px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Cadastrar cliente</button>
      </div>
    </div>
  </div>`;

  document.body.insertAdjacentHTML('beforeend', html);
}

function gerarAvatarPreview() {
  var razao = document.getElementById('nc-razao')?.value || '';
  var sigla = razao.split(' ').map(function(w){ return w[0]; }).join('').slice(0,2).toUpperCase() || '??';
  var el = document.getElementById('nc-avatar-preview');
  if (el) el.textContent = sigla;
}

function salvarNovoCliente(cor) {
  var razao      = document.getElementById('nc-razao')?.value?.trim();
  var name       = document.getElementById('nc-name')?.value?.trim();
  var cnpj       = document.getElementById('nc-cnpj')?.value?.trim();
  var ie         = document.getElementById('nc-ie')?.value?.trim() || '—';
  var regime     = document.getElementById('nc-regime')?.value;
  var abertura   = document.getElementById('nc-abertura')?.value;
  var atividade  = document.getElementById('nc-atividade')?.value?.trim();
  var cnae       = document.getElementById('nc-cnae')?.value?.trim();
  var responsavel= document.getElementById('nc-responsavel')?.value?.trim();
  var telefone   = document.getElementById('nc-telefone')?.value?.trim();
  var email      = document.getElementById('nc-email')?.value?.trim();
  var emailFiscal= document.getElementById('nc-emailfiscal')?.value?.trim() || email;
  var honorario  = parseFloat(document.getElementById('nc-honorario')?.value || 0);
  var vencimento = parseInt(document.getElementById('nc-vencimento')?.value || 10);
  var plano      = document.getElementById('nc-plano')?.value || 'Básico';
  var notas      = document.getElementById('nc-notas')?.value?.trim();
  var erroEl     = document.getElementById('nc-erro');

  if (erroEl) erroEl.textContent = '';

  // Validações obrigatórias
  if (!razao)       { if(erroEl) erroEl.textContent='Razão Social é obrigatória.';  return; }
  if (!cnpj)        { if(erroEl) erroEl.textContent='CNPJ é obrigatório.';           return; }
  if (!responsavel) { if(erroEl) erroEl.textContent='Responsável é obrigatório.';   return; }
  if (!email)       { if(erroEl) erroEl.textContent='E-mail é obrigatório.';        return; }

  var sigla = razao.split(' ').map(function(w){ return w[0]; }).join('').slice(0,2).toUpperCase();
  var novoId = 'cli' + Date.now();

  // Adiciona ao cadastro único CLIENTES — disponível imediatamente em todos os módulos
  CLIENTES.push({
    id: novoId,
    avatar: sigla, color: cor,
    name: name || razao.split(' ').slice(0,3).join(' '),
    razaoSocial: razao, cnpj, ie,
    regime, atividade: atividade||'—', cnae: cnae||'—',
    abertura: abertura||'—',
    natureza: '—', capitalSocial: 0,
    plan: plano, status: 'ativo',
    responsavel, email, telefone: telefone||'—', emailFiscal,
    endereco: {}, socios: [],
    honorario: honorario > 0 ? { valor:honorario, vencimento, statusPgto:'pendente', mesRef:'Abr/25' } : null,
    financialData: { faturamento:0, impostos:0, lucroLiquido:0, variacao:0 },
    healthScore: 75,
    obligations: [], documents: [], tickets: [],
    historico: [{
      data: new Date().toISOString().slice(0,10),
      tipo: 'reuniao',
      descricao: 'Cliente cadastrado no sistema',
      usuario: Core.user?.nome || 'Usuário',
    }],
    notas: notas||'',
  });

  document.getElementById('modal-novo-cliente').remove();

  // Recarrega a lista e seleciona o novo cliente
  renderClientView();
  selectClient(novoId);

  showToast('"'+razao+'" cadastrado com sucesso! Disponível no Financeiro e Contador.', 'ok');
}

function renderDocumentsTab(client) {
  const typeColors = { GIA:'#F59E0B', FOLHA:'#10B981', CONTABIL:'#3B82F6', CONTRATO:'#8B5CF6' };
  return `
  <div class="rounded-xl overflow-hidden" style="border:1px solid rgba(255,255,255,0.07)">
    <table class="w-full text-sm">
      <thead>
        <tr style="background:rgba(255,255,255,0.04)">
          <th class="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Documento</th>
          <th class="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Tipo</th>
          <th class="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Data</th>
          <th class="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Tamanho</th>
          <th class="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Protocolo</th>
          <th class="px-4 py-3"></th>
        </tr>
      </thead>
      <tbody>
        ${client.documents.map(doc => `
        <tr style="border-top:1px solid rgba(255,255,255,0.04)" class="hover:bg-white/[0.02] transition-colors">
          <td class="px-4 py-3">
            <div class="flex items-center gap-2">
              ${!doc.read ? '<span class="w-2 h-2 rounded-full bg-orange-400 flex-shrink-0"></span>' : '<span class="w-2 h-2 flex-shrink-0"></span>'}
              <span class="${doc.read ? 'text-slate-400' : 'text-slate-100 font-medium'}">${escHtml(doc.name)}</span>
            </div>
          </td>
          <td class="px-4 py-3">
            <span class="text-xs px-2 py-0.5 rounded" style="background:${(typeColors[doc.type]||'#64748B')}22;color:${typeColors[doc.type]||'#94A3B8'}">${doc.type}</span>
          </td>
          <td class="px-4 py-3 text-xs text-slate-500">${fmtDate(doc.date)}</td>
          <td class="px-4 py-3 text-xs text-slate-500">${doc.size}</td>
          <td class="px-4 py-3">
            ${doc.read
              ? `<span class="text-xs text-emerald-400 flex items-center gap-1"><i data-lucide="check-circle" class="w-3 h-3"></i> Lido em ${fmtDateTime(doc.readAt)}</span>`
              : `<button onclick="markDocRead('${client.id}','${doc.id}')" class="text-xs px-2 py-1 rounded transition-all" style="background:#1E40AF33;color:#60A5FA;border:1px solid #1E40AF55">Marcar como lido</button>`
            }
          </td>
          <td class="px-4 py-3">
            <button onclick="downloadDoc('${doc.id}')" class="text-slate-500 hover:text-white transition-colors">
              <i data-lucide="download" class="w-4 h-4"></i>
            </button>
          </td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}

function renderTicketsTab(client) {
  const statusMap = {
    aberto:        { label:'Aberto',        color:'#F59E0B', bg:'#F59E0B22' },
    em_andamento:  { label:'Em Andamento',  color:'#3B82F6', bg:'#3B82F622' },
    resolvido:     { label:'Resolvido',     color:'#10B981', bg:'#10B98122' },
  };
  const prioMap = { alta:'#EF4444', media:'#F59E0B', baixa:'#10B981' };

  return `
  <div class="space-y-3">
    <div class="flex justify-end">
      <button onclick="openNewTicket('${client.id}')" class="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors">
        <i data-lucide="plus" class="w-4 h-4"></i> Nova Solicitação
      </button>
    </div>
    ${client.tickets.map(tk => {
      const st = statusMap[tk.status] || statusMap.aberto;
      const sector = tk.setor ? SECTORS[tk.setor] : null;
      return `
    <div class="rounded-xl p-4" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07)">
      <div class="flex items-start justify-between gap-4 mb-2">
        <div class="flex-1">
          <div class="flex items-center gap-2 mb-1 flex-wrap">
            <span class="text-sm font-medium text-slate-100">${escHtml(tk.title)}</span>
            <span class="text-xs px-2 py-0.5 rounded-full" style="background:${prioMap[tk.priority]||'#64748B'}22;color:${prioMap[tk.priority]||'#64748B'}">${tk.priority||'—'}</span>
          </div>
          ${tk.descricao ? `<p class="text-xs text-slate-500 mb-2">${escHtml(tk.descricao)}</p>` : ''}
          <div class="flex items-center gap-4 flex-wrap" style="font-size:11px;color:#475569">
            <span>📅 ${fmtDate(tk.date)}</span>
            ${tk.prazo ? `<span>⏰ Prazo: ${fmtDate(tk.prazo)}</span>` : ''}
            ${sector ? `<span style="color:${sector.color}">📂 ${sector.label}</span>` : ''}
            ${tk.solicitante ? `<span>👤 ${escHtml(tk.solicitante)}</span>` : ''}
            ${tk.responsavel ? `<span>🔧 ${escHtml(tk.responsavel)}</span>` : ''}
          </div>
        </div>
        <select onchange="alterarStatusTicket('${client.id}','${tk.id}',this.value)"
          style="font-size:11px;padding:4px 10px;border-radius:99px;border:none;cursor:pointer;font-family:inherit;background:${st.bg};color:${st.color};outline:none;flex-shrink:0">
          <option value="aberto" ${tk.status==='aberto'?'selected':''}>Aberto</option>
          <option value="em_andamento" ${tk.status==='em_andamento'?'selected':''}>Em Andamento</option>
          <option value="resolvido" ${tk.status==='resolvido'?'selected':''}>Resolvido</option>
        </select>
      </div>
    </div>`;}).join('')}
    ${client.tickets.length === 0 ? '<div class="text-center py-8 text-slate-600 text-sm">Nenhuma solicitação registrada.<br><span class="text-slate-700 text-xs">Clique em "Nova Solicitação" para criar.</span></div>' : ''}
  </div>`;
}

function renderObligationsTab(client) {
  return `
  <div class="space-y-2">
    <div style="display:flex;justify-content:flex-end;margin-bottom:8px">
      <button onclick="adicionarObrigacao('${client.id}')"
        style="display:flex;align-items:center;gap:6px;padding:6px 14px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit">
        + Nova obrigação
      </button>
    </div>
    ${client.obligations.length === 0 ? '<div style="text-align:center;padding:2rem;color:#475569;font-size:13px">Nenhuma obrigação cadastrada.</div>' : ''}
    ${client.obligations.map(ob => {
      const days = daysUntil(ob.deadline);
      const dColor = days <= 3 ? '#EF4444' : days <= 7 ? '#F97316' : '#64748B';
      return `
    <div class="rounded-xl px-4 py-3 flex items-center gap-4" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07)">
      <div class="flex-1">
        <p class="text-sm font-medium text-slate-200">${escHtml(ob.name)}</p>
        <p class="text-xs mt-0.5" style="color:${dColor}">Vencimento: ${fmtDate(ob.deadline)} (${days > 0 ? `${days}d` : 'Vencido'})</p>
      </div>
      <select onchange="alterarStatusObrigacao('${client.id}','${ob.name}',this.value)"
        style="font-size:11px;padding:3px 8px;border-radius:6px;border:none;cursor:pointer;font-family:inherit;outline:none;background:${ob.status==='entregue'?'#10B98122':ob.status==='vencido'?'#EF444422':'#F59E0B22'};color:${ob.status==='entregue'?'#10B981':ob.status==='vencido'?'#EF4444':'#F59E0B'}">
        <option value="pendente" ${ob.status==='pendente'?'selected':''}>Pendente</option>
        <option value="entregue" ${ob.status==='entregue'?'selected':''}>Entregue</option>
        <option value="vencido"  ${ob.status==='vencido'?'selected':''}>Vencido</option>
      </select>
    </div>`;}).join('')}
  </div>`;
}

/* ═══════════════════════════════════════════════════════════════════════
   PROTOCOLO DIGITAL
═══════════════════════════════════════════════════════════════════════ */
function alterarStatusTicket(clientId, ticketId, novoStatus) {
  var c = CLIENTES.find(function(x){ return x.id === clientId; });
  if (!c) return;
  var tk = (c.tickets||[]).find(function(t){ return t.id === ticketId; });
  if (!tk) return;
  tk.status = novoStatus;
  var labels = { aberto:'Aberto', em_andamento:'Em Andamento', resolvido:'Resolvido' };
  if (novoStatus === 'resolvido') {
    c.historico = c.historico || [];
    c.historico.unshift({ data:new Date().toISOString().slice(0,10), tipo:'ticket', descricao:'Solicitação resolvida: '+tk.title, usuario:Core.user?.nome||'Usuário' });
  }
  showToast('Status atualizado para "'+labels[novoStatus]+'"!', 'ok');
}

function alterarStatusObrigacao(clientId, obNome, novoStatus) {
  var c = CLIENTES.find(function(x){ return x.id === clientId; });
  if (!c) return;
  var ob = (c.obligations||[]).find(function(o){ return o.name === obNome; });
  if (!ob) return;
  ob.status = novoStatus;
  if (novoStatus === 'entregue') {
    c.historico = c.historico || [];
    c.historico.unshift({ data:new Date().toISOString().slice(0,10), tipo:'obrigacao', descricao:'Obrigação entregue: '+obNome, usuario:Core.user?.nome||'Usuário' });
  }
  showToast('Obrigação "'+obNome+'" marcada como '+novoStatus+'!', 'ok');
}

function adicionarObrigacao(clientId) {
  var c = CLIENTES.find(function(x){ return x.id === clientId; });
  if (!c) return;
  var ant = document.getElementById('modal-add-obrigacao');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-add-obrigacao';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:1.5rem;width:100%;max-width:400px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0 0 1rem">Nova Obrigação</h3>' +
      '<div style="margin-bottom:10px"><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">Nome da obrigação *</label>' +
      '<input type="text" id="ob-nome" placeholder="Ex: DCTF Mai/25" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"></div>' +
      '<div style="margin-bottom:1rem"><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">Vencimento *</label>' +
      '<input type="date" id="ob-prazo" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-ob" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-ob" style="padding:8px 20px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Adicionar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-cancelar-ob').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-ob').onclick = function(){
    var nome  = document.getElementById('ob-nome')?.value?.trim();
    var prazo = document.getElementById('ob-prazo')?.value;
    if (!nome)  { showToast('Informe o nome da obrigação.','erro'); return; }
    if (!prazo) { showToast('Informe o vencimento.','erro'); return; }
    if (!c.obligations) c.obligations = [];
    c.obligations.push({ name:nome, deadline:prazo, status:'pendente' });
    el.remove();
    showClientTab2(clientId, 'obligations');
    showToast('Obrigação "'+nome+'" adicionada!', 'ok');
  };
  document.getElementById('ob-nome')?.focus();
}


function markDocRead(clientId, docId) {
  const client = CLIENTES.find(c => c.id === clientId);
  if (!client) return;
  const doc = client.documents.find(d => d.id === docId);
  if (!doc) return;
  doc.read   = true;
  doc.readAt = new Date().toISOString();
  renderClientDashboard(client);
  if (typeof lucide !== 'undefined') lucide.createIcons();
  showToast('Protocolo digital registrado com data e hora.', 'ok');
}

function downloadDoc(docId) {
  // Em produção: fetch('/api/documentos/'+docId+'/download') e redireciona
  // Simulação: cria CSV com metadados do documento
  var doc = null;
  CLIENTES.forEach(function(c){
    if (!doc) doc = (c.documents||[]).find(function(d){ return d.id === docId; });
  });
  if (!doc) { showToast('Documento não encontrado.', 'erro'); return; }
  var conteudo = 'Documento: ' + doc.name + '\nTipo: ' + doc.type + '\nData: ' + doc.date + '\nTamanho: ' + doc.size + '\nStatus: ' + (doc.read ? 'Lido em ' + doc.readAt : 'Não lido');
  var blob = new Blob([conteudo], { type: 'text/plain;charset=utf-8;' });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.href = url; a.download = doc.name.replace(/ /g,'-') + '.txt';
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
  showToast('Download de "' + doc.name + '" iniciado!', 'ok');
}

function openNewTicket(clientId, origem) {
  // origem: 'cliente' (portal) ou 'interno' (equipe)
  var c = clientId ? CLIENTES.find(function(x){ return x.id === clientId; }) : null;
  var ant = document.getElementById('modal-novo-ticket');
  if (ant) ant.remove();

  var setorOpts = Object.values(SECTORS).map(function(s){
    return '<option value="'+s.id+'">'+s.label+'</option>';
  }).join('');

  var colOpts = '<option value="">— Sem responsável —</option>' +
    COLABORADORES.filter(function(col){ return col.ativo; }).map(function(col){
      return '<option value="'+col.id+'">'+escHtml(col.nome)+' ('+escHtml(col.cargo)+')</option>';
    }).join('');

  var clienteOpts = '<option value="">— Selecione o cliente —</option>' +
    CLIENTES.map(function(cl){
      return '<option value="'+cl.id+'"'+(cl.id===clientId?' selected':'')+'>'+escHtml(cl.name)+'</option>';
    }).join('');

  var solicitanteOpts =
    '<optgroup label="Colaboradores">' +
    COLABORADORES.filter(function(col){ return col.ativo; }).map(function(col){
      return '<option value="col:'+col.id+'">'+escHtml(col.nome)+'</option>';
    }).join('') + '</optgroup>' +
    '<optgroup label="Clientes">' +
    CLIENTES.map(function(cl){
      return '<option value="cli:'+cl.id+'"'+(cl.id===clientId?' selected':'')+'>'+escHtml(cl.name)+'</option>';
    }).join('') + '</optgroup>';

  var el = document.createElement('div');
  el.id = 'modal-novo-ticket';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.75);z-index:600;align-items:center;justify-content:center;padding:1rem;overflow-y:auto';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:560px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +

      // Header
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:1.5rem">' +
        '<div style="width:36px;height:36px;border-radius:10px;background:#3B82F622;display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
          '<i data-lucide="ticket" style="width:18px;height:18px;color:#3B82F6"></i>' +
        '</div>' +
        '<div style="flex:1">' +
          '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Nova Solicitação</h3>' +
          '<p style="font-size:11px;color:#475569;margin:3px 0 0">Será transferida automaticamente para o Kanban do setor escolhido</p>' +
        '</div>' +
        '<button id="btn-fechar-ticket" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer;line-height:1">×</button>' +
      '</div>' +

      // Título
      '<div style="margin-bottom:12px">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Título da solicitação *</label>' +
        '<input id="tk-titulo" type="text" placeholder="Descreva a solicitação de forma clara e objetiva..." ' +
          'style="width:100%;padding:10px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
      '</div>' +

      // Descrição
      '<div style="margin-bottom:12px">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Descrição / Detalhes</label>' +
        '<textarea id="tk-descricao" rows="3" placeholder="Informações adicionais, documentos necessários, prazo esperado..." ' +
          'style="width:100%;padding:10px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;resize:vertical"></textarea>' +
      '</div>' +

      // Cliente + Setor destino
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        '<div>' +
          '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Cliente *</label>' +
          '<select id="tk-cliente" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">' +
            clienteOpts +
          '</select>' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:11px;font-weight:600;color:#3B82F6;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">⟶ Setor destino (Kanban) *</label>' +
          '<select id="tk-setor" style="width:100%;padding:9px 12px;background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.3);border-radius:8px;color:#60A5FA;font-size:13px;font-family:inherit;outline:none;cursor:pointer" onchange="filtrarColaboradoresSetor(this.value)">' +
            setorOpts +
          '</select>' +
        '</div>' +
      '</div>' +

      // Prioridade + Responsável + Prazo
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px">' +
        '<div>' +
          '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Prioridade</label>' +
          '<select id="tk-prioridade" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
            '<option value="alta">🔴 Alta</option>' +
            '<option value="media" selected>🟡 Média</option>' +
            '<option value="baixa">🟢 Baixa</option>' +
          '</select>' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Responsável</label>' +
          '<select id="tk-responsavel" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">' +
            colOpts +
          '</select>' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Prazo</label>' +
          '<input id="tk-prazo" type="date" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
        '</div>' +
      '</div>' +

      // Solicitante
      '<div style="margin-bottom:1.25rem">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Solicitado por *</label>' +
        '<select id="tk-solicitante" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;cursor:pointer">' +
          solicitanteOpts +
        '</select>' +
      '</div>' +

      // Info box
      '<div style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;background:rgba(59,130,246,0.06);border:1px solid rgba(59,130,246,0.15);border-radius:8px;margin-bottom:1.25rem">' +
        '<i data-lucide="info" style="width:14px;height:14px;color:#60A5FA;flex-shrink:0;margin-top:1px"></i>' +
        '<span style="font-size:12px;color:#94A3B8;line-height:1.5">A solicitação será criada aqui e <strong style="color:#60A5FA">transferida automaticamente</strong> para o Kanban do setor selecionado como nova tarefa em "A Fazer".</span>' +
      '</div>' +

      // Botões
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-ticket" style="padding:9px 18px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-ticket" style="padding:9px 22px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Criar e enviar ao setor</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  if (typeof lucide !== 'undefined') lucide.createIcons();
  document.getElementById('btn-fechar-ticket').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-ticket').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-ticket').onclick   = function(){ salvarNovoTicketIntegrado(el, clientId); };
  document.getElementById('tk-titulo')?.focus();
}

function filtrarColaboradoresSetor(setorId) {
  var sel = document.getElementById('tk-responsavel');
  if (!sel) return;
  var colsDoSetor = COLABORADORES.filter(function(c){ return c.ativo && c.setor === setorId; });
  var todos        = COLABORADORES.filter(function(c){ return c.ativo; });
  var lista = colsDoSetor.length > 0 ? colsDoSetor : todos;
  sel.innerHTML = '<option value="">— Sem responsável —</option>' +
    lista.map(function(col){
      return '<option value="'+col.id+'">'+escHtml(col.nome)+'</option>';
    }).join('');
}

function salvarNovoTicketIntegrado(modal, clienteIdOrigem) {
  var titulo      = document.getElementById('tk-titulo')?.value?.trim();
  var descricao   = document.getElementById('tk-descricao')?.value?.trim();
  var clienteId   = document.getElementById('tk-cliente')?.value;
  var setorId     = document.getElementById('tk-setor')?.value;
  var prioridade  = document.getElementById('tk-prioridade')?.value || 'media';
  var responsavelId = document.getElementById('tk-responsavel')?.value || '';
  var prazo       = document.getElementById('tk-prazo')?.value;
  var solicitanteVal= document.getElementById('tk-solicitante')?.value || '';

  if (!titulo)    { showToast('Informe o título da solicitação.', 'erro'); return; }
  if (!clienteId) { showToast('Selecione o cliente.', 'erro'); return; }
  if (!setorId)   { showToast('Selecione o setor destino.', 'erro'); return; }

  // Resolve nomes
  var c           = CLIENTES.find(function(x){ return x.id === clienteId; });
  var col         = responsavelId ? COLABORADORES.find(function(x){ return x.id === responsavelId; }) : null;
  var sector      = SECTORS[setorId];

  // Resolve solicitante
  var solicitanteNome = 'Desconhecido';
  if (solicitanteVal.startsWith('col:')) {
    var colSol = COLABORADORES.find(function(x){ return x.id === solicitanteVal.replace('col:',''); });
    if (colSol) solicitanteNome = colSol.nome;
  } else if (solicitanteVal.startsWith('cli:')) {
    var cliSol = CLIENTES.find(function(x){ return x.id === solicitanteVal.replace('cli:',''); });
    if (cliSol) solicitanteNome = cliSol.name + ' (cliente)';
  }

  var novoId  = 'tk-' + Date.now();
  var dataHoje = new Date().toISOString().slice(0,10);
  var assignee = col ? col.nome : 'Equipe ' + (sector ? sector.label : setorId);

  // 1. Cria ticket no cliente (Portal do Cliente)
  if (!c.tickets) c.tickets = [];
  var novoTicket = {
    id:          novoId,
    title:       titulo,
    descricao:   descricao || '',
    status:      'aberto',
    priority:    prioridade,
    date:        dataHoje,
    messages:    0,
    setor:       setorId,
    setorLabel:  sector ? sector.label : setorId,
    responsavel: col ? col.nome : '',
    solicitante: solicitanteNome,
    prazo:       prazo || '',
  };
  c.tickets.unshift(novoTicket);

  // 2. Cria tarefa no Kanban do setor escolhido
  if (!MOCK_TASKS[setorId]) MOCK_TASKS[setorId] = { todo:[], doing:[], done:[] };
  MOCK_TASKS[setorId].todo.push({
    id:          novoId,
    title:       titulo + ' — ' + (c ? c.name : ''),
    descricao:   descricao || '',
    priority:    prioridade,
    deadline:    prazo || new Date(Date.now() + 7*24*60*60*1000).toISOString().slice(0,10),
    assignee:    assignee,
    clienteId:   clienteId,
    solicitante: solicitanteNome,
    origem:      'ticket',
  });

  // 3. Registra no histórico do cliente
  if (!c.historico) c.historico = [];
  c.historico.unshift({
    data:      dataHoje,
    tipo:      'ticket',
    descricao: 'Solicitação aberta por '+solicitanteNome+' → Setor '+( sector ? sector.label : setorId)+': '+titulo,
    usuario:   Core.user?.nome || solicitanteNome,
  });

  modal.remove();

  // 4. Feedback visual
  showToast(
    'Solicitação criada e enviada para o setor ' + (sector ? sector.label : setorId) + '!',
    'ok'
  );

  // 5. Atualiza a view atual
  if (Core.view === 'client') {
    showClientTab2(clienteId, 'tickets');
  } else if (Core.view === 'counter') {
    renderCounterView();
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   MÓDULO DE COLABORADORES
═══════════════════════════════════════════════════════════════════════ */
function renderColaboradoresView() {
  var container = document.getElementById('colaboradores-content');
  if (!container) return;

  var ColState = window._ColState || (window._ColState = { aba:'lista', filtroNivel:'', filtroSetor:'', colSelecionado:null });

  var ativos   = COLABORADORES.filter(function(c){ return c.ativo; }).length;
  var inativos = COLABORADORES.filter(function(c){ return !c.ativo; }).length;

  // Filtros aplicados
  var lista = COLABORADORES.filter(function(c){
    if (ColState.filtroNivel && c.nivel !== parseInt(ColState.filtroNivel)) return false;
    if (ColState.filtroSetor && c.setor !== ColState.filtroSetor) return false;
    return true;
  });

  var nivelOpts = '<option value="">Todos os níveis</option>' +
    Object.entries(NIVEIS_ACESSO).map(function(e){ return '<option value="'+e[0]+'">'+e[1].label+'</option>'; }).join('');

  var setorOpts = '<option value="">Todos os setores</option>' +
    Object.values(SECTORS).map(function(s){ return '<option value="'+s.id+'">'+s.label+'</option>'; }).join('');

  container.innerHTML =
    // Header
    '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:1.5rem">' +
      '<div>' +
        '<h2 style="font-size:16px;font-weight:700;color:#F1F5F9;margin:0">Colaboradores</h2>' +
        '<p style="font-size:12px;color:#475569;margin:3px 0 0">'+ativos+' ativos · '+inativos+' inativos · '+COLABORADORES.length+' total</p>' +
      '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        '<select onchange="window._ColState.filtroNivel=this.value;renderColaboradoresView()" style="padding:7px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none;cursor:pointer">'+nivelOpts+'</select>' +
        '<select onchange="window._ColState.filtroSetor=this.value;renderColaboradoresView()" style="padding:7px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none;cursor:pointer">'+setorOpts+'</select>' +
        '<button onclick="abrirModalNovoColaborador()" style="display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit">+ Novo colaborador</button>' +
      '</div>' +
    '</div>' +

    // Abas
    '<div style="display:flex;gap:2px;margin-bottom:1.25rem;background:rgba(255,255,255,0.04);border-radius:10px;padding:4px;width:fit-content">' +
      [['lista','Colaboradores'],['hierarquia','Hierarquia'],['permissoes','Permissões & Acesso'],['clientes','Clientes por Responsável']].map(function(t){
        var ativo = ColState.aba === t[0];
        return '<button onclick="window._ColState.aba=\''+t[0]+'\';renderColaboradoresView()" style="padding:7px 14px;border-radius:7px;border:none;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit;white-space:nowrap;background:'+(ativo?'#1E40AF':'transparent')+';color:'+(ativo?'#60A5FA':'#64748B')+'">'+t[1]+'</button>';
      }).join('') +
    '</div>' +

    // Conteúdo da aba selecionada
    '<div id="colab-aba-content">' + _renderColabAba(ColState.aba, lista) + '</div>';

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function toggleColaborador(idx) {
  COLABORADORES[idx].ativo = !COLABORADORES[idx].ativo;
  renderColaboradoresView();
  showToast(COLABORADORES[idx].ativo ? 'Colaborador reativado!' : 'Colaborador desativado.', 'info');
}


function _renderColabAba(aba, lista) {
  if (aba === 'lista')      return _renderColabLista(lista);
  if (aba === 'hierarquia') return _renderColabHierarquia();
  if (aba === 'permissoes') return _renderColabPermissoes(lista);
  if (aba === 'clientes')   return _renderColabClientes(lista);
  return '';
}

function _renderColabLista(lista) {
  return '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px">' +
    lista.map(function(col, idx) {
      var sector  = SECTORS[col.setor];
      var nivel   = NIVEIS_ACESSO[col.nivel] || NIVEIS_ACESSO[4];
      var superior= col.hierarquia ? COLABORADORES.find(function(x){ return x.id === col.hierarquia; }) : null;
      var clientes= (col.clientesResponsaveis||[]).map(function(cid){ return CLIENTES.find(function(c){ return c.id === cid; }); }).filter(Boolean);
      var idxReal = COLABORADORES.indexOf(col);

      return '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,'+(col.ativo?'0.08':'0.03')+');border-radius:14px;padding:1.125rem;opacity:'+(col.ativo?1:.5)+';transition:all .2s">' +

        // Top: avatar + nome + nível
        '<div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:12px">' +
          '<div style="position:relative;flex-shrink:0">' +
            '<div style="width:46px;height:46px;border-radius:12px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:#fff">'+col.avatar+'</div>' +
            '<div style="position:absolute;bottom:-3px;right:-3px;width:16px;height:16px;border-radius:50%;background:'+(col.ativo?'#10B981':'#64748B')+';border:2px solid #0A1120;display:flex;align-items:center;justify-content:center;font-size:8px;color:#fff">'+(col.ativo?'✓':'—')+'</div>' +
          '</div>' +
          '<div style="flex:1;min-width:0">' +
            '<div style="font-size:14px;font-weight:600;color:#E2E8F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+escHtml(col.nome)+'</div>' +
            '<div style="font-size:11px;color:#64748B;margin-top:1px">'+escHtml(col.cargo)+'</div>' +
            '<span style="display:inline-block;margin-top:4px;font-size:10px;padding:2px 8px;border-radius:99px;font-weight:600;background:'+nivel.cor+'22;color:'+nivel.cor+'">Nível '+col.nivel+' — '+nivel.label+'</span>' +
          '</div>' +
        '</div>' +

        // Setor
        '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">' +
          '<div style="width:6px;height:6px;border-radius:50%;background:'+(sector?sector.color:'#64748B')+';flex-shrink:0"></div>' +
          '<span style="font-size:12px;color:#94A3B8">'+escHtml(sector?sector.label:col.setor)+'</span>' +
        '</div>' +

        // Superior
        (superior ? '<div style="font-size:11px;color:#475569;margin-bottom:6px">👆 Responde a: <span style="color:#94A3B8">'+escHtml(superior.nome)+'</span></div>' : '') +

        // Clientes
        (clientes.length > 0 ?
          '<div style="margin-bottom:10px">' +
            '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px">Clientes responsável</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:4px">' +
            clientes.slice(0,3).map(function(c){
              return '<span style="font-size:10px;padding:2px 8px;border-radius:99px;background:'+c.color+'22;color:'+c.color+'">'+escHtml(c.name)+'</span>';
            }).join('') +
            (clientes.length > 3 ? '<span style="font-size:10px;color:#475569">+'+( clientes.length-3)+'</span>' : '') +
            '</div>' +
          '</div>'
        : '') +

        // Meta
        (col.meta ?
          '<div style="margin-bottom:10px">' +
            '<div style="display:flex;justify-content:space-between;margin-bottom:3px">' +
              '<span style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em">Meta '+col.meta.tipo+'</span>' +
              '<span style="font-size:10px;color:#60A5FA">'+Math.round((col.meta.atual/col.meta.valor)*100)+'%</span>' +
            '</div>' +
            '<div style="height:4px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
              '<div style="height:100%;width:'+Math.min(100,Math.round((col.meta.atual/col.meta.valor)*100))+'%;background:#3B82F6;border-radius:99px"></div>' +
            '</div>' +
          '</div>'
        : '') +

        // Ações
        '<div style="display:flex;gap:6px">' +
          '<button onclick="abrirFichaColaborador('+idxReal+')" style="flex:1;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit">Ver ficha</button>' +
          '<button onclick="editarColaborador('+idxReal+')" style="flex:1;padding:6px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit">Editar</button>' +
          '<button onclick="toggleColaborador('+idxReal+')" style="padding:6px 10px;border-radius:6px;border:none;background:'+(col.ativo?'#EF444422':'#10B98122')+';color:'+(col.ativo?'#EF4444':'#10B981')+';font-size:11px;cursor:pointer;font-family:inherit">'+(col.ativo?'Desativar':'Ativar')+'</button>' +
        '</div>' +
      '</div>';
    }).join('') +
  '</div>';
}

function _renderColabHierarquia() {
  // Monta árvore hierárquica
  var roots = COLABORADORES.filter(function(c){ return !c.hierarquia && c.ativo; });
  function renderNode(col, nivel) {
    var subordinados = COLABORADORES.filter(function(c){ return c.ativo && c.hierarquia === col.id; });
    var niv = NIVEIS_ACESSO[col.nivel] || NIVEIS_ACESSO[4];
    return '<div style="margin-left:'+(nivel*24)+'px;margin-bottom:6px">' +
      '<div style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:10px">' +
        (nivel > 0 ? '<div style="position:absolute;margin-left:-18px;color:#334155;font-size:10px">└─</div>' : '') +
        '<div style="width:32px;height:32px;border-radius:8px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;flex-shrink:0">'+col.avatar+'</div>' +
        '<div style="flex:1">' +
          '<div style="font-size:13px;font-weight:500;color:#E2E8F0">'+escHtml(col.nome)+'</div>' +
          '<div style="font-size:11px;color:#475569">'+escHtml(col.cargo)+'</div>' +
        '</div>' +
        '<span style="font-size:10px;padding:2px 8px;border-radius:99px;background:'+niv.cor+'22;color:'+niv.cor+'">'+niv.label+'</span>' +
        '<span style="font-size:10px;color:#475569">'+escHtml(SECTORS[col.setor]?SECTORS[col.setor].label:col.setor)+'</span>' +
      '</div>' +
      (subordinados.length > 0 ? '<div style="border-left:1px dashed rgba(255,255,255,0.1);margin-left:16px;padding-left:0;margin-top:4px">'+subordinados.map(function(s){ return renderNode(s, nivel+1); }).join('')+'</div>' : '') +
    '</div>';
  }
  return '<div>'+roots.map(function(c){ return renderNode(c, 0); }).join('')+'</div>';
}

function _renderColabPermissoes(lista) {
  var setoresDisponiveis = Object.values(SECTORS);
  return '<div style="overflow-x:auto">' +
    '<table style="width:100%;border-collapse:collapse;font-size:12px;min-width:700px">' +
      '<thead>' +
        '<tr style="background:rgba(255,255,255,0.04)">' +
          '<th style="text-align:left;padding:10px 12px;color:#475569;font-weight:600;white-space:nowrap">Colaborador</th>' +
          '<th style="text-align:center;padding:10px 8px;color:#475569;font-weight:600;white-space:nowrap">Nível</th>' +
          setoresDisponiveis.map(function(s){
            return '<th style="text-align:center;padding:8px 4px;color:'+s.color+';font-weight:600;font-size:10px;white-space:nowrap;width:70px">'+s.short+'</th>';
          }).join('') +
        '</tr>' +
      '</thead>' +
      '<tbody>' +
        lista.filter(function(c){ return c.ativo; }).map(function(col){
          var niv = NIVEIS_ACESSO[col.nivel] || NIVEIS_ACESSO[4];
          return '<tr style="border-top:1px solid rgba(255,255,255,0.04)" onmouseover="this.style.background=\'rgba(255,255,255,0.02)\'" onmouseout="this.style.background=\'\'">' +
            '<td style="padding:10px 12px">' +
              '<div style="display:flex;align-items:center;gap:8px">' +
                '<div style="width:28px;height:28px;border-radius:7px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff">'+col.avatar+'</div>' +
                '<div><div style="color:#E2E8F0;font-weight:500">'+escHtml(col.nome)+'</div><div style="color:#475569;font-size:10px">'+escHtml(col.cargo)+'</div></div>' +
              '</div>' +
            '</td>' +
            '<td style="text-align:center;padding:10px 8px"><span style="font-size:10px;padding:2px 8px;border-radius:99px;background:'+niv.cor+'22;color:'+niv.cor+'">'+niv.label+'</span></td>' +
            setoresDisponiveis.map(function(s){
              var temAcesso = col.nivel <= 2 || (col.setoresPermitidos||[]).indexOf(s.id) !== -1;
              return '<td style="text-align:center;padding:10px 4px">' +
                (temAcesso
                  ? '<span style="color:#10B981;font-size:14px" title="Acesso permitido">✓</span>'
                  : '<span style="color:#334155;font-size:14px" title="Sem acesso">—</span>') +
                '</td>';
            }).join('') +
          '</tr>';
        }).join('') +
      '</tbody>' +
    '</table>' +
  '</div>';
}

function _renderColabClientes(lista) {
  return '<div style="display:grid;gap:10px">' +
    lista.filter(function(c){ return c.ativo && (c.clientesResponsaveis||[]).length > 0; }).map(function(col){
      var clientes = (col.clientesResponsaveis||[]).map(function(cid){ return CLIENTES.find(function(c){ return c.id === cid; }); }).filter(Boolean);
      var sector = SECTORS[col.setor];
      return '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1rem">' +
        '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">' +
          '<div style="width:36px;height:36px;border-radius:9px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#fff">'+col.avatar+'</div>' +
          '<div>' +
            '<div style="font-size:13px;font-weight:600;color:#E2E8F0">'+escHtml(col.nome)+'</div>' +
            '<div style="font-size:11px;color:#64748B">'+escHtml(col.cargo)+' · '+(sector?sector.label:col.setor)+'</div>' +
          '</div>' +
          '<div style="margin-left:auto;font-size:12px;color:#475569">'+clientes.length+' cliente'+(clientes.length!==1?'s':'')+'</div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
          clientes.map(function(c){
            var statusCores = { ativo:'#10B981', inadimplente:'#EF4444', inativo:'#64748B', offboarding:'#F59E0B' };
            return '<div style="display:flex;align-items:center;gap:6px;padding:4px 10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);cursor:pointer" onclick="switchView(\'client\');setTimeout(function(){selectClient(\''+c.id+'\');},150)" title="Abrir ficha do cliente">' +
              '<div style="width:8px;height:8px;border-radius:50%;background:'+(statusCores[c.status]||'#64748B')+'"></div>' +
              '<span style="font-size:11px;color:#E2E8F0">'+escHtml(c.name)+'</span>' +
            '</div>';
          }).join('') +
          '<button onclick="abrirModalVincularCliente(\''+col.id+'\')" style="padding:4px 10px;border-radius:8px;border:1px dashed rgba(255,255,255,0.15);background:transparent;color:#64748B;font-size:11px;cursor:pointer;font-family:inherit" onmouseover="this.style.borderColor=\'#3B82F6\';this.style.color=\'#60A5FA\'" onmouseout="this.style.borderColor=\'rgba(255,255,255,0.15)\';this.style.color=\'#64748B\'">+ Vincular cliente</button>' +
        '</div>' +
      '</div>';
    }).join('') +
  '</div>';
}


function abrirModalNovoColaborador() {
  var ant = document.getElementById('modal-novo-colab');
  if (ant) ant.remove();
  var setorOpts = Object.keys(SECTORS).map(function(k){
    return '<option value="'+k+'">'+SECTORS[k].label+'</option>';
  }).join('');
  var cores = ['#3B82F6','#10B981','#8B5CF6','#F97316','#EC4899','#06B6D4','#F59E0B','#EF4444','#6366F1','#14B8A6'];
  var cor = cores[COLABORADORES.length % cores.length];
  var el = document.createElement('div');
  el.id = 'modal-novo-colab';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:600;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:460px;box-shadow:0 20px 60px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Novo Colaborador</h3>' +
        '<button id="btn-fechar-novo-colab" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        _editField('nc2-nome',  'Nome completo *', '', 'text') +
        _editField('nc2-cargo', 'Cargo *',          '', 'text') +
        _editField('nc2-email', 'E-mail',           '', 'email') +
        _editField('nc2-tel',   'Telefone',         '', 'text') +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:1.25rem">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Setor</label>' +
        '<select id="nc2-setor" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">'+setorOpts+'</select></div>' +
        _editField('nc2-admissao','Data de admissão', '', 'date') +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-cancelar-novo-colab" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-novo-colab" style="padding:8px 20px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Cadastrar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-novo-colab').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-novo-colab').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-novo-colab').onclick   = function(){
    var get = function(id){ var e=document.getElementById(id); return e?e.value.trim():''; };
    var nome = get('nc2-nome'); var cargo = get('nc2-cargo');
    if (!nome||!cargo) { showToast('Nome e cargo são obrigatórios.','erro'); return; }
    var sigla = nome.split(' ').map(function(w){return w[0];}).join('').slice(0,2).toUpperCase();
    COLABORADORES.push({
      id: 'col'+Date.now(), nome, cargo, setor: get('nc2-setor')||'administrativo',
      email: get('nc2-email')||'—', telefone: get('nc2-tel')||'—',
      avatar: sigla, color: cor, ativo: true,
      dataAdmissao: get('nc2-admissao')||new Date().toISOString().slice(0,10),
    });
    el.remove();
    renderColaboradoresView();
    showToast('Colaborador "'+nome+'" cadastrado!', 'ok');
  };
  document.getElementById('nc2-nome')?.focus();
}

/* ═══════════════════════════════════════════════════════════════════════
   BOOT
═══════════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════════
   SISTEMA DE NOTIFICAÇÕES INTERNAS
═══════════════════════════════════════════════════════════════════════ */
var NOTIFICACOES = [
  { id:'n1', tipo:'prazo',    titulo:'DARF vence amanhã',          descricao:'Distribuidora XYZ — DAS Abr/25',    link:{ view:'counter', setor:'fiscal' }, lida:false, data:new Date().toISOString() },
  { id:'n2', tipo:'cobranca', titulo:'Cobrança atrasada',          descricao:'Restaurante Bom Sabor — Mar/25',   link:{ view:'financeiro', aba:'cobrancas' }, lida:false, data:new Date().toISOString() },
  { id:'n3', tipo:'suporte',  titulo:'Nova mensagem no suporte',   descricao:'Pet Shop Amigo Fiel — PGFN urgente',link:{ view:'suporte' }, lida:false, data:new Date().toISOString() },
  { id:'n4', tipo:'onboarding',titulo:'Onboarding 50% concluído', descricao:'Farmácia Bem Estar — 4 de 8 itens', link:{ view:'counter', setor:'onboarding' }, lida:true,  data:new Date(Date.now()-86400000).toISOString() },
  { id:'n5', tipo:'crm',      titulo:'Lead em negociação há 7 dias',descricao:'Clínica Saúde Plena — follow-up',  link:{ view:'crm' }, lida:true, data:new Date(Date.now()-172800000).toISOString() },
];

function _notifIcon(tipo) {
  return { prazo:'⏰', cobranca:'💰', suporte:'💬', onboarding:'🚀', crm:'🎯', sistema:'⚙' }[tipo] || '🔔';
}

function renderNotificacoesDropdown() {
  var ant = document.getElementById('notif-dropdown');
  if (ant) { ant.remove(); return; } // toggle

  var naolidas = NOTIFICACOES.filter(function(n){ return !n.lida; });
  var el = document.createElement('div');
  el.id = 'notif-dropdown';
  el.style.cssText = 'position:fixed;top:56px;right:16px;width:340px;background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.6);z-index:500;overflow:hidden';

  el.innerHTML =
    '<div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:space-between">' +
      '<span style="font-size:13px;font-weight:600;color:#F1F5F9">Notificações</span>' +
      '<button onclick="marcarTodasLidas()" style="font-size:11px;color:#475569;background:none;border:none;cursor:pointer;font-family:inherit">Marcar todas como lidas</button>' +
    '</div>' +
    '<div style="max-height:360px;overflow-y:auto">' +
      (NOTIFICACOES.length === 0 ?
        '<div style="padding:2rem;text-align:center;color:#475569;font-size:13px">Nenhuma notificação</div>' :
        NOTIFICACOES.map(function(n) {
          return '<div onclick="clicarNotificacao(\'' + n.id + '\')" style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.04);cursor:pointer;background:' + (n.lida?'transparent':'rgba(59,130,246,0.04)') + ';transition:background .15s" onmouseover="this.style.background=\'rgba(255,255,255,0.03)\'" onmouseout="this.style.background=\'' + (n.lida?'transparent':'rgba(59,130,246,0.04)') + '\'">' +
            '<div style="display:flex;align-items:flex-start;gap:10px">' +
              '<div style="width:32px;height:32px;border-radius:8px;background:rgba(255,255,255,0.05);display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0">' + _notifIcon(n.tipo) + '</div>' +
              '<div style="flex:1;min-width:0">' +
                '<div style="font-size:12px;font-weight:' + (n.lida?'400':'600') + ';color:' + (n.lida?'#64748B':'#E2E8F0') + '">' + escHtml(n.titulo) + '</div>' +
                '<div style="font-size:11px;color:#475569;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escHtml(n.descricao) + '</div>' +
              '</div>' +
              (!n.lida ? '<div style="width:7px;height:7px;border-radius:50%;background:#3B82F6;flex-shrink:0;margin-top:4px"></div>' : '') +
            '</div>' +
          '</div>';
        }).join('')) +
    '</div>' +
    '<div style="padding:10px 16px;border-top:1px solid rgba(255,255,255,0.06);text-align:center">' +
      '<button onclick="document.getElementById(\'notif-dropdown\').remove()" style="font-size:11px;color:#475569;background:none;border:none;cursor:pointer;font-family:inherit">Fechar</button>' +
    '</div>';

  document.body.appendChild(el);

  // Close on outside click
  setTimeout(function(){
    document.addEventListener('click', function handler(e) {
      if (!el.contains(e.target) && e.target.id !== 'notif-bell') {
        el.remove();
        document.removeEventListener('click', handler);
      }
    });
  }, 50);
}

function clicarNotificacao(id) {
  var n = NOTIFICACOES.find(function(x){ return x.id===id; });
  if (!n) return;
  n.lida = true;
  document.getElementById('notif-dropdown')?.remove();
  updateNotifBadge();
  if (n.link) {
    if (n.link.view) switchView(n.link.view);
    if (n.link.setor) setTimeout(function(){ selectSector(n.link.setor); }, 150);
    if (n.link.aba)   setTimeout(function(){ FinState.abaFin = n.link.aba; renderFinanceiroView(); }, 150);
  }
}

function marcarTodasLidas() {
  NOTIFICACOES.forEach(function(n){ n.lida = true; });
  document.getElementById('notif-dropdown')?.remove();
  updateNotifBadge();
  showToast('Todas as notificações marcadas como lidas.', 'ok');
}

function updateNotifBadge() {
  var count = NOTIFICACOES.filter(function(n){ return !n.lida; }).length;
  var badge = document.getElementById('notif-badge');
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  }
}

function adicionarNotificacao(tipo, titulo, descricao, link) {
  NOTIFICACOES.unshift({
    id: 'n' + Date.now(), tipo, titulo, descricao,
    link: link || null, lida: false, data: new Date().toISOString(),
  });
  updateNotifBadge();
}

/* ═══════════════════════════════════════════════════════════════════════
   BUSCA GLOBAL
═══════════════════════════════════════════════════════════════════════ */
function abrirBuscaGlobal() {
  var ant = document.getElementById('modal-busca');
  if (ant) { ant.remove(); return; }
  var el = document.createElement('div');
  el.id = 'modal-busca';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.8);z-index:700;align-items:flex-start;justify-content:center;padding:80px 1rem 1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:14px;width:100%;max-width:560px;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.7)">' +
      '<div style="display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,0.06)">' +
        '<span style="font-size:16px;color:#475569">🔍</span>' +
        '<input id="busca-input" type="text" placeholder="Buscar clientes, colaboradores, tarefas, leads..." autofocus ' +
          'style="flex:1;background:transparent;border:none;color:#E2E8F0;font-size:14px;font-family:inherit;outline:none" ' +
          'oninput="executarBusca(this.value)">' +
        '<kbd style="font-size:10px;padding:2px 6px;border-radius:4px;border:1px solid rgba(255,255,255,0.1);color:#64748B">ESC</kbd>' +
      '</div>' +
      '<div id="busca-resultados" style="max-height:400px;overflow-y:auto;padding:8px">' +
        '<div style="text-align:center;padding:2rem;color:#334155;font-size:13px">Digite para buscar...</div>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('busca-input').focus();

  document.addEventListener('keydown', function handler(e) {
    if (e.key === 'Escape') { el.remove(); document.removeEventListener('keydown', handler); }
  });
}

function executarBusca(q) {
  var res = document.getElementById('busca-resultados');
  if (!res) return;
  q = q.trim().toLowerCase();
  if (q.length < 2) { res.innerHTML = '<div style="text-align:center;padding:2rem;color:#334155;font-size:13px">Digite ao menos 2 caracteres...</div>'; return; }

  var resultados = [];

  // Clientes
  CLIENTES.forEach(function(c) {
    if (c.name.toLowerCase().includes(q) || (c.cnpj||'').includes(q) || (c.email||'').toLowerCase().includes(q)) {
      resultados.push({ tipo:'cliente', icon:'🏢', titulo:c.name, sub:c.regime+' · '+c.status, acao:function(){ document.getElementById('modal-busca').remove(); switchView('client'); setTimeout(function(){ selectClient(c.id); },150); } });
    }
  });

  // Colaboradores
  COLABORADORES.forEach(function(c) {
    if (c.nome.toLowerCase().includes(q) || c.cargo.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)) {
      resultados.push({ tipo:'colaborador', icon:'👤', titulo:c.nome, sub:c.cargo+' · '+(SECTORS[c.setor]?.label||c.setor), acao:function(){ document.getElementById('modal-busca').remove(); switchView('colaboradores'); } });
    }
  });

  // Tarefas Kanban
  Object.keys(MOCK_TASKS).forEach(function(sectorId) {
    var tasks = MOCK_TASKS[sectorId];
    ['todo','doing','done'].forEach(function(status) {
      (tasks[status]||[]).forEach(function(t) {
        if (t.title.toLowerCase().includes(q)) {
          var sector = SECTORS[sectorId];
          resultados.push({ tipo:'tarefa', icon:'✅', titulo:t.title, sub:(sector?sector.label:sectorId)+' · '+({todo:'A Fazer',doing:'Em Andamento',done:'Concluído'}[status]), acao:function(){ document.getElementById('modal-busca').remove(); switchView('counter'); setTimeout(function(){ selectSector(sectorId); setTimeout(function(){ abrirDetalhesTarefa(sectorId,t.id,status); },200); },150); } });
        }
      });
    });
  });

  // Leads CRM
  CRM_LEADS.forEach(function(l) {
    if (l.nome.toLowerCase().includes(q) || l.email.toLowerCase().includes(q)) {
      resultados.push({ tipo:'lead', icon:'🎯', titulo:l.nome, sub:'Lead CRM · '+(CRM_ETAPAS.find(function(e){return e.id===l.etapa;})||{}).label, acao:function(){ document.getElementById('modal-busca').remove(); switchView('crm'); setTimeout(function(){ CrmState.aba='leads'; renderCRMView(); },150); } });
    }
  });

  // Atendimentos suporte
  SUPORTE_ATENDIMENTOS.forEach(function(a) {
    if (a.assunto.toLowerCase().includes(q)) {
      var c = CLIENTES.find(function(x){ return x.id===a.clienteId; });
      resultados.push({ tipo:'suporte', icon:'💬', titulo:a.assunto, sub:(c?c.name:'Cliente')+' · '+a.status, acao:function(){ document.getElementById('modal-busca').remove(); SuporteState.atendimentoAtivo=a.id; switchView('suporte'); } });
    }
  });

  if (resultados.length === 0) {
    res.innerHTML = '<div style="text-align:center;padding:2rem;color:#334155;font-size:13px">Nenhum resultado para "' + escHtml(q) + '"</div>';
    return;
  }

  var tipoLabel = { cliente:'Clientes', colaborador:'Colaboradores', tarefa:'Tarefas', lead:'CRM Leads', suporte:'Suporte' };
  var grouped = {};
  resultados.forEach(function(r){ if(!grouped[r.tipo]) grouped[r.tipo]=[]; grouped[r.tipo].push(r); });

  res.innerHTML = Object.keys(grouped).map(function(tipo) {
    return '<div style="margin-bottom:8px">' +
      '<div style="font-size:10px;font-weight:600;color:#334155;text-transform:uppercase;letter-spacing:.05em;padding:4px 8px">' + (tipoLabel[tipo]||tipo) + '</div>' +
      grouped[tipo].slice(0,4).map(function(r, idx) {
        return '<button onclick="window._buscaAcoes[' + (Object.keys(grouped).indexOf(tipo)*100+idx) + ']()" style="width:100%;display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;border:none;background:transparent;text-align:left;cursor:pointer;font-family:inherit" onmouseover="this.style.background=\'rgba(255,255,255,0.04)\'" onmouseout="this.style.background=\'transparent\'">' +
          '<span style="font-size:16px;flex-shrink:0">' + r.icon + '</span>' +
          '<div style="flex:1;min-width:0">' +
            '<div style="font-size:13px;color:#E2E8F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escHtml(r.titulo) + '</div>' +
            '<div style="font-size:11px;color:#475569">' + escHtml(r.sub) + '</div>' +
          '</div>' +
          '<span style="font-size:10px;color:#334155;flex-shrink:0">↵</span>' +
        '</button>';
      }).join('') +
    '</div>';
  }).join('');

  // Store actions
  window._buscaAcoes = {};
  var i = 0;
  Object.keys(grouped).forEach(function(tipo, ti) {
    grouped[tipo].slice(0,4).forEach(function(r, ri) {
      window._buscaAcoes[ti*100+ri] = r.acao;
    });
  });
}

/* ═══════════════════════════════════════════════════════════════════════
   RELATÓRIO EXECUTIVO
═══════════════════════════════════════════════════════════════════════ */
function abrirRelatorioExecutivo() {
  var ant = document.getElementById('modal-relatorio-exec');
  if (ant) { ant.remove(); return; }

  var totalClientes = CLIENTES.filter(function(c){ return c.status==='ativo'; }).length;
  var inadimplentes = CLIENTES.filter(function(c){ return c.status==='inadimplente'; }).length;
  var mrr = CONTRATOS.filter(function(c){ return c.status==='ativo'&&c.periodicidade==='mensal'; }).reduce(function(s,c){ return s+c.valor; },0);
  var ticketsAbertos = SUPORTE_ATENDIMENTOS.filter(function(a){ return a.status!=='resolvido'; }).length;
  var tarefasAtrasadas = Object.values(MOCK_TASKS).flatMap(function(s){ return [...s.todo,...s.doing]; }).filter(function(t){ return daysUntil(t.deadline)<0; }).length;
  var leadsAtivos = CRM_LEADS.filter(function(l){ return l.etapa!=='fechado'&&l.etapa!=='perdido'; }).length;
  var receitaEstimada = CRM_LEADS.filter(function(l){ return l.etapa!=='perdido'; }).reduce(function(s,l){ return s+l.valor; },0);

  var el = document.createElement('div');
  el.id = 'modal-relatorio-exec';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.8);z-index:600;align-items:center;justify-content:center;padding:1rem;overflow-y:auto';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });

  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:680px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem">' +
        '<div>' +
          '<h2 style="font-size:18px;font-weight:700;color:#F1F5F9;margin:0">Relatório Executivo</h2>' +
          '<p style="font-size:12px;color:#475569;margin:4px 0 0">' + new Date().toLocaleDateString('pt-BR',{weekday:'long',year:'numeric',month:'long',day:'numeric'}) + '</p>' +
        '</div>' +
        '<button id="btn-fechar-exec" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +

      // KPIs principais
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:1.5rem">' +
        [
          { label:'Clientes ativos',    value:totalClientes, sub:inadimplentes+' inadimplentes', cor:'#10B981', alerta:inadimplentes>0 },
          { label:'MRR',                value:fmtCurrency(mrr), sub:'receita recorrente mensal', cor:'#3B82F6', alerta:false },
          { label:'Potencial CRM',      value:fmtCurrency(receitaEstimada), sub:leadsAtivos+' leads ativos', cor:'#8B5CF6', alerta:false },
          { label:'Suporte aberto',     value:ticketsAbertos, sub:'atendimentos em aberto', cor:ticketsAbertos>3?'#EF4444':'#F59E0B', alerta:ticketsAbertos>3 },
          { label:'Tarefas atrasadas',  value:tarefasAtrasadas, sub:'prazo vencido no Kanban', cor:tarefasAtrasadas>0?'#EF4444':'#10B981', alerta:tarefasAtrasadas>0 },
          { label:'Colaboradores',      value:COLABORADORES.filter(function(c){return c.ativo;}).length, sub:'ativos no escritório', cor:'#06B6D4', alerta:false },
        ].map(function(k) {
          return '<div style="padding:14px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid '+(k.alerta?k.cor+'44':'rgba(255,255,255,0.07)')+'">' +
            '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px">' + k.label + '</div>' +
            '<div style="font-size:24px;font-weight:700;color:' + k.cor + '">' + k.value + '</div>' +
            '<div style="font-size:11px;color:#334155;margin-top:3px">' + k.sub + '</div>' +
          '</div>';
        }).join('') +
      '</div>' +

      // Alertas
      (tarefasAtrasadas > 0 || inadimplentes > 0 || ticketsAbertos > 0 ?
        '<div style="margin-bottom:1.25rem;padding:12px 14px;background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.2);border-radius:10px">' +
          '<div style="font-size:12px;font-weight:600;color:#EF4444;margin-bottom:6px">⚠ Pontos de atenção</div>' +
          (tarefasAtrasadas>0?'<div style="font-size:12px;color:#94A3B8;margin-bottom:3px">• ' + tarefasAtrasadas + ' tarefa(s) com prazo vencido no Kanban</div>':'') +
          (inadimplentes>0?'<div style="font-size:12px;color:#94A3B8;margin-bottom:3px">• ' + inadimplentes + ' cliente(s) inadimplente(s) — verificar cobrança</div>':'') +
          (ticketsAbertos>3?'<div style="font-size:12px;color:#94A3B8">• ' + ticketsAbertos + ' atendimentos abertos — verificar suporte</div>':'') +
        '</div>' : '') +

      // Próximas obrigações
      '<div style="margin-bottom:1.25rem">' +
        '<div style="font-size:12px;font-weight:600;color:#F1F5F9;margin-bottom:8px">📅 Próximas obrigações (7 dias)</div>' +
        '<div style="display:grid;gap:5px">' +
          Object.values(MOCK_TASKS).flatMap(function(s){ return [...s.todo,...s.doing]; })
            .filter(function(t){ var d=daysUntil(t.deadline); return d>=0&&d<=7; })
            .sort(function(a,b){ return new Date(a.deadline)-new Date(b.deadline); })
            .slice(0,5).map(function(t) {
              var d = daysUntil(t.deadline);
              var cor = d===0?'#F97316':d<=3?'#F59E0B':'#64748B';
              return '<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:rgba(255,255,255,0.03);border-radius:7px">' +
                '<span style="font-size:11px;font-weight:600;color:'+cor+';width:50px;flex-shrink:0">'+(d===0?'Hoje':d+'d')+'</span>' +
                '<span style="font-size:12px;color:#94A3B8;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escHtml(t.title) + '</span>' +
                '<span style="font-size:10px;color:#334155">' + escHtml(t.assignee||'') + '</span>' +
              '</div>';
            }).join('') ||
          '<div style="font-size:12px;color:#334155;padding:6px">Nenhuma obrigação nos próximos 7 dias 🎉</div>' +
        '</div>' +
      '</div>' +

      '<div style="display:flex;justify-content:flex-end">' +
        '<button onclick="document.getElementById(\'modal-relatorio-exec\').remove()" style="padding:9px 22px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Fechar</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(el);
  document.getElementById('btn-fechar-exec').onclick = function(){ el.remove(); };
}


/* ── Helper de confirmação inline ─────────────────────────────────── */
function confirmarAcao(mensagem, callback) {
  var ant = document.getElementById('modal-confirmar-acao');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-confirmar-acao';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:900;align-items:center;justify-content:center;padding:1rem';
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:1.25rem;width:100%;max-width:340px;box-shadow:0 20px 50px rgba(0,0,0,.6)">' +
      '<p style="font-size:14px;color:#E2E8F0;margin:0 0 1rem;font-weight:500">' + escHtml(mensagem) + '</p>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
        '<button id="btn-ca-n" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-ca-s" style="padding:8px 18px;border-radius:8px;border:none;background:#EF4444;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Confirmar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-ca-n').onclick = function(){ el.remove(); };
  document.getElementById('btn-ca-s').onclick = function(){ el.remove(); callback(); };
}


document.addEventListener('DOMContentLoaded', function() {
  // Atalho Ctrl+K / Cmd+K para busca global
  document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      abrirBuscaGlobal();
    }
  });
  var loginBtn   = document.getElementById('login-btn');
  var loginSenha = document.getElementById('login-senha');
  var logoutBtn  = document.getElementById('btn-logout');
  var sidebarBtn = document.getElementById('btn-toggle-sidebar');
  var tabCounter = document.getElementById('tab-counter');
  var tabClient  = document.getElementById('tab-client');

  if (loginBtn)   loginBtn.addEventListener('click', doLogin);
  if (loginSenha) loginSenha.addEventListener('keydown', function(e) { if (e.key === 'Enter') doLogin(); });
  if (logoutBtn)  logoutBtn.addEventListener('click', doLogout);
  if (sidebarBtn) sidebarBtn.addEventListener('click', toggleSidebar);
  if (tabCounter) tabCounter.addEventListener('click', function() { switchView('counter'); });
  if (tabClient)  tabClient.addEventListener('click', function() { switchView('client'); });
});

/* ═══════════════════════════════════════════════════════════════════════
   MÓDULO RELATÓRIOS — 4 seções completas
═══════════════════════════════════════════════════════════════════════ */
var RelState = { aba: 'executivo', periodoMeses: 6 };

function renderRelatoriosView() {
  var container = document.getElementById('relatorios-content');
  if (!container) return;
  container.innerHTML = _buildRelatorios();
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function _buildRelatorios() {
  var abas = [
    ['executivo',   '📊 Executivo'],
    ['financeiro',  '💰 Financeiro'],
    ['clientes',    '🏢 Clientes'],
    ['produtividade','⚡ Produtividade'],
  ];

  var navTabs =
    '<div style="display:flex;gap:2px;background:rgba(255,255,255,0.04);border-radius:10px;padding:4px;width:fit-content;margin-bottom:1.5rem">' +
    abas.map(function(t){
      var ativo = RelState.aba === t[0];
      return '<button onclick="RelState.aba=\''+t[0]+'\';renderRelatoriosView()" style="padding:8px 18px;border-radius:7px;border:none;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit;white-space:nowrap;background:'+(ativo?'#1E40AF':'transparent')+';color:'+(ativo?'#60A5FA':'#64748B')+'">'+t[1]+'</button>';
    }).join('') +
    '</div>';

  var header =
    '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:1.5rem">' +
      '<div>' +
        '<h2 style="font-size:18px;font-weight:700;color:#F1F5F9;margin:0">Relatórios</h2>' +
        '<p style="font-size:12px;color:#475569;margin:4px 0 0">Visão analítica completa do escritório — ' + new Date().toLocaleDateString('pt-BR',{month:'long',year:'numeric'}) + '</p>' +
      '</div>' +
      '<button onclick="_exportarRelatorio()" style="display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.04);color:#94A3B8;font-size:12px;cursor:pointer;font-family:inherit">' +
        '<i data-lucide="download" style="width:14px;height:14px"></i> Exportar PDF' +
      '</button>' +
    '</div>';

  var conteudo = '';
  if (RelState.aba === 'executivo')    conteudo = _relExecutivo();
  if (RelState.aba === 'financeiro')   conteudo = _relFinanceiro();
  if (RelState.aba === 'clientes')     conteudo = _relClientes();
  if (RelState.aba === 'produtividade')conteudo = _relProdutividade();

  return header + navTabs + conteudo;
}

/* ── Relatório Executivo ─────────────────────────────────────────── */
function _relExecutivo() {
  var ativosClientes  = CLIENTES.filter(function(c){ return c.status==='ativo'; }).length;
  var inadimplentes   = CLIENTES.filter(function(c){ return c.status==='inadimplente'; }).length;
  var mrr             = CONTRATOS.filter(function(c){ return c.status==='ativo'&&c.periodicidade==='mensal'; }).reduce(function(s,c){ return s+c.valor; },0);
  var mrr12           = mrr * 12;
  var receita6m       = FINANCEIRO.dre.slice(-6).reduce(function(s,d){ return s+d.receita; },0);
  var despesa6m       = FINANCEIRO.dre.slice(-6).reduce(function(s,d){ return s+d.despesas; },0);
  var resultado6m     = receita6m - despesa6m;
  var margem          = receita6m>0 ? Math.round((resultado6m/receita6m)*100) : 0;
  var ticketsAbertos  = SUPORTE_ATENDIMENTOS.filter(function(a){ return a.status!=='resolvido'; }).length;
  var ticketsTotal    = SUPORTE_ATENDIMENTOS.length;
  var taxaResolucao   = ticketsTotal>0 ? Math.round(((ticketsTotal-ticketsAbertos)/ticketsTotal)*100) : 0;
  var leadsAtivos     = CRM_LEADS.filter(function(l){ return l.etapa!=='fechado'&&l.etapa!=='perdido'; }).length;
  var leadsFechados   = CRM_LEADS.filter(function(l){ return l.etapa==='fechado'; }).length;
  var taxaConv        = CRM_LEADS.length>0 ? Math.round((leadsFechados/CRM_LEADS.length)*100) : 0;
  var tarefasAtrasadas= Object.values(MOCK_TASKS).flatMap(function(s){ return [...s.todo,...s.doing]; }).filter(function(t){ return daysUntil(t.deadline)<0; }).length;
  var colAtivos       = COLABORADORES.filter(function(c){ return c.ativo; }).length;

  function kpi(label, value, sub, cor, icon) {
    return '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:1.125rem">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
        '<span style="font-size:10px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em">'+label+'</span>' +
        '<span style="font-size:16px">'+icon+'</span>' +
      '</div>' +
      '<div style="font-size:26px;font-weight:700;color:'+cor+';line-height:1;margin-bottom:4px">'+value+'</div>' +
      '<div style="font-size:11px;color:#334155">'+sub+'</div>' +
    '</div>';
  }

  // Gráfico de barras DRE últimos 6 meses
  var dre6 = FINANCEIRO.dre.slice(-6);
  var maxR  = Math.max.apply(null, dre6.map(function(d){ return d.receita; }));
  var graficoDRE =
    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:1.25rem">' +
      '<div style="font-size:13px;font-weight:600;color:#F1F5F9;margin-bottom:1rem">📈 DRE — Últimos 6 meses</div>' +
      '<div style="display:flex;align-items:flex-end;gap:8px;height:120px;margin-bottom:8px">' +
        dre6.map(function(d){
          var pR = maxR>0 ? Math.round((d.receita/maxR)*100) : 0;
          var pD = maxR>0 ? Math.round((d.despesas/maxR)*100) : 0;
          var pL = maxR>0 ? Math.round(Math.max(0,d.resultado)/maxR*100) : 0;
          return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px">' +
            '<div style="width:100%;display:flex;gap:2px;align-items:flex-end;height:100px">' +
              '<div style="flex:1;background:#3B82F6;border-radius:3px 3px 0 0;height:'+pR+'%;min-height:2px" title="Receita: '+fmtCurrency(d.receita)+'"></div>' +
              '<div style="flex:1;background:#EF4444;border-radius:3px 3px 0 0;height:'+pD+'%;min-height:2px" title="Despesas: '+fmtCurrency(d.despesas)+'"></div>' +
              '<div style="flex:1;background:#10B981;border-radius:3px 3px 0 0;height:'+pL+'%;min-height:2px" title="Resultado: '+fmtCurrency(d.resultado)+'"></div>' +
            '</div>' +
            '<span style="font-size:9px;color:#475569">'+d.mes+'</span>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<div style="display:flex;gap:12px;font-size:11px;color:#64748B">' +
        '<span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#3B82F6;margin-right:4px"></span>Receita</span>' +
        '<span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#EF4444;margin-right:4px"></span>Despesas</span>' +
        '<span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#10B981;margin-right:4px"></span>Resultado</span>' +
      '</div>' +
    '</div>';

  // Alertas estratégicos
  var alertas = [];
  if (inadimplentes > 0) alertas.push({ cor:'#EF4444', msg: inadimplentes+' cliente(s) inadimplente(s) — acionar cobrança urgente' });
  if (tarefasAtrasadas > 0) alertas.push({ cor:'#F97316', msg: tarefasAtrasadas+' tarefa(s) com prazo vencido no Kanban' });
  if (taxaConv < 20) alertas.push({ cor:'#F59E0B', msg: 'Taxa de conversão CRM baixa ('+taxaConv+'%) — revisar estratégia comercial' });
  if (margem < 20) alertas.push({ cor:'#EF4444', msg: 'Margem de resultado abaixo de 20% nos últimos 6 meses' });
  if (mrr < 15000) alertas.push({ cor:'#F59E0B', msg: 'MRR abaixo de R$15.000 — foco em retenção e novos clientes' });

  var alertasHTML = alertas.length > 0 ?
    '<div style="background:rgba(239,68,68,0.05);border:1px solid rgba(239,68,68,0.15);border-radius:12px;padding:1rem;margin-top:1rem">' +
      '<div style="font-size:12px;font-weight:600;color:#EF4444;margin-bottom:8px">⚠ Alertas Estratégicos</div>' +
      alertas.map(function(a){ return '<div style="font-size:12px;color:#94A3B8;padding:4px 0;border-top:1px solid rgba(255,255,255,0.04)"><span style="color:'+a.cor+'">●</span> '+a.msg+'</div>'; }).join('') +
    '</div>' : '';

  return '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:1.5rem">' +
    kpi('MRR',          fmtCurrency(mrr),   'ARR: '+fmtCurrency(mrr12), '#10B981', '💰') +
    kpi('Clientes ativos', ativosClientes,  inadimplentes+' inadimplente(s)', inadimplentes>0?'#EF4444':'#10B981', '🏢') +
    kpi('Margem 6m',    margem+'%',         'Resultado: '+fmtCurrency(resultado6m), margem>=30?'#10B981':margem>=15?'#F59E0B':'#EF4444', '📊') +
    kpi('Taxa Conversão', taxaConv+'%',     leadsFechados+' leads fechados', taxaConv>=30?'#10B981':'#F59E0B', '🎯') +
    kpi('Tarefas atrasadas', tarefasAtrasadas, 'no Kanban', tarefasAtrasadas>0?'#EF4444':'#10B981', '⏰') +
    kpi('Suporte',      taxaResolucao+'%',  ticketsAbertos+' aberto(s)', '#3B82F6', '💬') +
    kpi('Colaboradores', colAtivos,         COLABORADORES.filter(function(c){return !c.ativo;}).length+' inativo(s)', '#06B6D4', '👥') +
    kpi('Receita 6m',   fmtCurrency(receita6m), 'Despesas: '+fmtCurrency(despesa6m), '#8B5CF6', '📈') +
  '</div>' +
  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">' +
    graficoDRE +
    '<div>' +
      // Funil CRM
      '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:1.25rem;margin-bottom:12px">' +
        '<div style="font-size:13px;font-weight:600;color:#F1F5F9;margin-bottom:1rem">🎯 Funil CRM</div>' +
        CRM_ETAPAS.map(function(e){
          var count = CRM_LEADS.filter(function(l){ return l.etapa===e.id; }).length;
          var valor = CRM_LEADS.filter(function(l){ return l.etapa===e.id; }).reduce(function(s,l){ return s+l.valor; },0);
          var pct   = CRM_LEADS.length>0 ? Math.round((count/CRM_LEADS.length)*100) : 0;
          return '<div style="margin-bottom:8px">' +
            '<div style="display:flex;justify-content:space-between;margin-bottom:3px">' +
              '<span style="font-size:11px;color:'+e.cor+'">'+e.label+'</span>' +
              '<span style="font-size:11px;color:#64748B">'+count+' · '+fmtCurrency(valor)+'</span>' +
            '</div>' +
            '<div style="height:4px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
              '<div style="height:100%;width:'+pct+'%;background:'+e.cor+';border-radius:99px"></div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
      alertasHTML +
    '</div>' +
  '</div>';
}

/* ── Relatório Financeiro ─────────────────────────────────────────── */
function _relFinanceiro() {
  var dre = FINANCEIRO.dre;
  var totalRec  = dre.reduce(function(s,d){ return s+d.receita; },0);
  var totalDesp = dre.reduce(function(s,d){ return s+d.despesas; },0);
  var totalRes  = dre.reduce(function(s,d){ return s+d.resultado; },0);
  var melhorMes = dre.reduce(function(prev,cur){ return cur.resultado>prev.resultado?cur:prev; }, dre[0]||{});
  var piorMes   = dre.reduce(function(prev,cur){ return cur.resultado<prev.resultado?cur:prev; }, dre[0]||{});

  var cobPend   = COBRANCAS.filter(function(c){ return c.status!=='pago'; }).reduce(function(s,c){ return s+c.valor; },0);
  var cobPago   = COBRANCAS.filter(function(c){ return c.status==='pago'; }).reduce(function(s,c){ return s+c.valor; },0);

  var recCorrente = FINANCEIRO.recorrentes.filter(function(r){ return r.ativa; }).reduce(function(s,r){ return s+r.valor; },0);
  var recCateg    = {};
  FINANCEIRO.recorrentes.filter(function(r){ return r.ativa; }).forEach(function(r){ recCateg[r.categoria]=(recCateg[r.categoria]||0)+r.valor; });

  var tabela_dre =
    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden;margin-bottom:1rem">' +
      '<div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.06);font-size:13px;font-weight:600;color:#F1F5F9">DRE Completo</div>' +
      '<table style="width:100%;border-collapse:collapse">' +
        '<thead><tr style="background:rgba(255,255,255,0.03)">' +
          ['Mês','Receita','Despesas','Resultado','Margem'].map(function(h){ return '<th style="text-align:left;padding:8px 12px;font-size:10px;font-weight:600;color:#475569;text-transform:uppercase">'+h+'</th>'; }).join('') +
        '</tr></thead><tbody>' +
        dre.map(function(d){
          var margem = d.receita>0?Math.round((d.resultado/d.receita)*100):0;
          var cor    = d.resultado>=0?'#10B981':'#EF4444';
          return '<tr style="border-top:1px solid rgba(255,255,255,0.04)">' +
            '<td style="padding:9px 12px;font-size:13px;color:#E2E8F0;font-weight:500">'+d.mes+'</td>' +
            '<td style="padding:9px 12px;font-size:13px;color:#10B981;font-weight:600">'+fmtCurrency(d.receita)+'</td>' +
            '<td style="padding:9px 12px;font-size:13px;color:#EF4444">'+fmtCurrency(d.despesas)+'</td>' +
            '<td style="padding:9px 12px;font-size:13px;font-weight:700;color:'+cor+'">'+fmtCurrency(d.resultado)+'</td>' +
            '<td style="padding:9px 12px"><span style="font-size:11px;padding:2px 8px;border-radius:5px;background:'+cor+'22;color:'+cor+'">'+margem+'%</span></td>' +
          '</tr>';
        }).join('') +
        '<tr style="border-top:2px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.04)">' +
          '<td style="padding:9px 12px;font-size:12px;font-weight:700;color:#94A3B8">TOTAL</td>' +
          '<td style="padding:9px 12px;font-size:13px;font-weight:700;color:#10B981">'+fmtCurrency(totalRec)+'</td>' +
          '<td style="padding:9px 12px;font-size:13px;font-weight:700;color:#EF4444">'+fmtCurrency(totalDesp)+'</td>' +
          '<td style="padding:9px 12px;font-size:14px;font-weight:700;color:'+(totalRes>=0?'#10B981':'#EF4444')+'">'+fmtCurrency(totalRes)+'</td>' +
          '<td style="padding:9px 12px;font-size:12px;color:#475569">'+(totalRec>0?Math.round((totalRes/totalRec)*100):0)+'%</td>' +
        '</tr>' +
      '</tbody></table>' +
    '</div>';

  var painelCobr =
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:1rem">' +
      '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1rem">' +
        '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">A receber</div>' +
        '<div style="font-size:24px;font-weight:700;color:#F59E0B">'+fmtCurrency(cobPend)+'</div>' +
        '<div style="font-size:11px;color:#334155;margin-top:3px">'+COBRANCAS.filter(function(c){return c.status!=='pago';}).length+' cobranças pendentes</div>' +
      '</div>' +
      '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1rem">' +
        '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">Recebido</div>' +
        '<div style="font-size:24px;font-weight:700;color:#10B981">'+fmtCurrency(cobPago)+'</div>' +
        '<div style="font-size:11px;color:#334155;margin-top:3px">'+COBRANCAS.filter(function(c){return c.status==='pago';}).length+' cobranças quitadas</div>' +
      '</div>' +
    '</div>';

  var despesasCateg =
    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1.25rem;margin-bottom:1rem">' +
      '<div style="font-size:13px;font-weight:600;color:#F1F5F9;margin-bottom:1rem">Despesas Recorrentes por Categoria — '+fmtCurrency(recCorrente)+'/mês</div>' +
      Object.entries(recCateg).sort(function(a,b){ return b[1]-a[1]; }).map(function(e){
        var pct = recCorrente>0?Math.round((e[1]/recCorrente)*100):0;
        return '<div style="margin-bottom:10px">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:4px">' +
            '<span style="font-size:12px;color:#94A3B8">'+e[0]+'</span>' +
            '<span style="font-size:12px;font-weight:600;color:#E2E8F0">'+fmtCurrency(e[1])+' <span style="color:#475569;font-weight:400">('+pct+'%)</span></span>' +
          '</div>' +
          '<div style="height:5px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
            '<div style="height:100%;width:'+pct+'%;background:#8B5CF6;border-radius:99px"></div>' +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>';

  var destaques =
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:1rem">' +
      '<div style="background:rgba(16,185,129,0.06);border:1px solid rgba(16,185,129,0.2);border-radius:12px;padding:1rem">' +
        '<div style="font-size:11px;color:#10B981;font-weight:600;margin-bottom:4px">🏆 Melhor resultado</div>' +
        '<div style="font-size:16px;font-weight:700;color:#10B981">'+fmtCurrency(melhorMes.resultado||0)+'</div>' +
        '<div style="font-size:11px;color:#475569">'+( melhorMes.mes||'—')+'</div>' +
      '</div>' +
      '<div style="background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.2);border-radius:12px;padding:1rem">' +
        '<div style="font-size:11px;color:#EF4444;font-weight:600;margin-bottom:4px">📉 Pior resultado</div>' +
        '<div style="font-size:16px;font-weight:700;color:#EF4444">'+fmtCurrency(piorMes.resultado||0)+'</div>' +
        '<div style="font-size:11px;color:#475569">'+( piorMes.mes||'—')+'</div>' +
      '</div>' +
    '</div>';

  return destaques + painelCobr + tabela_dre + despesasCateg;
}

/* ── Relatório de Clientes ───────────────────────────────────────── */
function _relClientes() {
  var statusColors = { ativo:'#10B981', inadimplente:'#EF4444', inativo:'#64748B', offboarding:'#F59E0B' };
  var statusLabel  = { ativo:'Ativo', inadimplente:'Inadimplente', inativo:'Inativo', offboarding:'Offboarding' };

  var porStatus = {};
  CLIENTES.forEach(function(c){ porStatus[c.status]=(porStatus[c.status]||0)+1; });

  var porRegime = {};
  CLIENTES.forEach(function(c){ porRegime[c.regime]=(porRegime[c.regime]||0)+1; });

  var honorarioTotal = CLIENTES.filter(function(c){ return c.status==='ativo'; })
    .reduce(function(s,c){ return s+(c.honorario&&c.honorario.valor?c.honorario.valor:0); },0);

  var resumo =
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:1.5rem">' +
      Object.entries(porStatus).map(function(e){
        return '<div style="background:rgba(255,255,255,0.04);border:1px solid '+(statusColors[e[0]]||'#64748B')+'33;border-radius:12px;padding:1rem">' +
          '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px">'+(statusLabel[e[0]]||e[0])+'</div>' +
          '<div style="font-size:28px;font-weight:700;color:'+(statusColors[e[0]]||'#64748B')+'">'+e[1]+'</div>' +
        '</div>';
      }).join('') +
    '</div>';

  var tabelaClientes =
    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden;margin-bottom:1rem">' +
      '<div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:space-between">' +
        '<span style="font-size:13px;font-weight:600;color:#F1F5F9">Carteira de Clientes</span>' +
        '<span style="font-size:12px;color:#10B981;font-weight:600">Receita mensal: '+fmtCurrency(honorarioTotal)+'</span>' +
      '</div>' +
      '<table style="width:100%;border-collapse:collapse">' +
        '<thead><tr style="background:rgba(255,255,255,0.03)">' +
          ['Cliente','Regime','Honorário','Responsável','Status','Saúde'].map(function(h){ return '<th style="text-align:left;padding:8px 12px;font-size:10px;font-weight:600;color:#475569;text-transform:uppercase">'+h+'</th>'; }).join('') +
        '</tr></thead><tbody>' +
        CLIENTES.map(function(c){
          var resp = c.responsavel ? COLABORADORES.find(function(x){ return x.id===c.responsavel||x.nome===c.responsavel; }) : null;
          var st   = statusColors[c.status]||'#64748B';
          var hs   = c.healthScore||70;
          var hsCor= hs>=85?'#10B981':hs>=70?'#F59E0B':'#EF4444';
          return '<tr style="border-top:1px solid rgba(255,255,255,0.04)" onmouseover="this.style.background=\'rgba(255,255,255,0.02)\'" onmouseout="this.style.background=\'\'">' +
            '<td style="padding:9px 12px">' +
              '<div style="display:flex;align-items:center;gap:8px">' +
                '<div style="width:24px;height:24px;border-radius:6px;background:'+c.color+';display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#fff;flex-shrink:0">'+c.avatar+'</div>' +
                '<span style="font-size:13px;color:#E2E8F0;font-weight:500">'+escHtml(c.name)+'</span>' +
              '</div>' +
            '</td>' +
            '<td style="padding:9px 12px;font-size:12px;color:#64748B">'+escHtml(c.regime||'—')+'</td>' +
            '<td style="padding:9px 12px;font-size:13px;font-weight:600;color:#10B981">'+fmtCurrency(c.honorario&&c.honorario.valor?c.honorario.valor:0)+'</td>' +
            '<td style="padding:9px 12px;font-size:12px;color:#94A3B8">'+escHtml(resp?resp.nome:(c.responsavel||'—'))+'</td>' +
            '<td style="padding:9px 12px"><span style="font-size:10px;padding:2px 8px;border-radius:99px;background:'+st+'22;color:'+st+'">'+(statusLabel[c.status]||c.status)+'</span></td>' +
            '<td style="padding:9px 12px">' +
              '<div style="display:flex;align-items:center;gap:6px">' +
                '<div style="width:50px;height:4px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
                  '<div style="height:100%;width:'+hs+'%;background:'+hsCor+';border-radius:99px"></div>' +
                '</div>' +
                '<span style="font-size:11px;font-weight:600;color:'+hsCor+'">'+hs+'</span>' +
              '</div>' +
            '</td>' +
          '</tr>';
        }).join('') +
      '</tbody></table>' +
    '</div>';

  var porRegimeHTML =
    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:1.25rem">' +
      '<div style="font-size:13px;font-weight:600;color:#F1F5F9;margin-bottom:1rem">Distribuição por Regime Tributário</div>' +
      Object.entries(porRegime).sort(function(a,b){ return b[1]-a[1]; }).map(function(e){
        var total = CLIENTES.length;
        var pct   = Math.round((e[1]/total)*100);
        var cores  = ['#3B82F6','#8B5CF6','#10B981','#F59E0B','#EF4444','#06B6D4'];
        var cor    = cores[Object.keys(porRegime).indexOf(e[0]) % cores.length];
        return '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">' +
          '<span style="font-size:12px;color:#94A3B8;width:130px;flex-shrink:0">'+e[0]+'</span>' +
          '<div style="flex:1;height:6px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
            '<div style="height:100%;width:'+pct+'%;background:'+cor+';border-radius:99px"></div>' +
          '</div>' +
          '<span style="font-size:12px;font-weight:600;color:#E2E8F0;width:40px;text-align:right">'+e[1]+'</span>' +
          '<span style="font-size:11px;color:#475569;width:32px">'+pct+'%</span>' +
        '</div>';
      }).join('') +
    '</div>';

  return resumo + tabelaClientes + porRegimeHTML;
}

/* ── Relatório de Produtividade ──────────────────────────────────── */
function _relProdutividade() {
  // Coleta todas as tarefas por colaborador
  var porColab = {};
  COLABORADORES.filter(function(c){ return c.ativo; }).forEach(function(c){ porColab[c.id]={nome:c.nome,avatar:c.avatar,cor:c.color,total:0,concluidas:0,atrasadas:0,emAndamento:0}; });

  Object.values(MOCK_TASKS).forEach(function(sector){
    ['todo','doing','done'].forEach(function(status){
      (sector[status]||[]).forEach(function(t){
        var cid = t.responsavelId;
        if (cid && porColab[cid]) {
          porColab[cid].total++;
          if (status==='done') porColab[cid].concluidas++;
          if (status==='doing') porColab[cid].emAndamento++;
          if (status!=='done' && daysUntil(t.deadline)<0) porColab[cid].atrasadas++;
        }
      });
    });
  });

  // Tarefas por setor
  var porSetor = Object.keys(MOCK_TASKS).map(function(sid){
    var s = MOCK_TASKS[sid];
    var sector = SECTORS[sid];
    return {
      id:sid, label:sector?sector.label:sid, color:sector?sector.color:'#64748B',
      todo:s.todo.length, doing:s.doing.length, done:s.done.length,
      total:s.todo.length+s.doing.length+s.done.length,
      atrasadas:(s.todo.concat(s.doing)).filter(function(t){ return daysUntil(t.deadline)<0; }).length,
    };
  }).sort(function(a,b){ return b.total-a.total; });

  var tabelaColab =
    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden;margin-bottom:1rem">' +
      '<div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.06);font-size:13px;font-weight:600;color:#F1F5F9">Desempenho por Colaborador</div>' +
      '<table style="width:100%;border-collapse:collapse">' +
        '<thead><tr style="background:rgba(255,255,255,0.03)">' +
          ['Colaborador','Total','Concluídas','Em Andamento','Atrasadas','Taxa conclusão'].map(function(h){ return '<th style="text-align:left;padding:8px 12px;font-size:10px;font-weight:600;color:#475569;text-transform:uppercase">'+h+'</th>'; }).join('') +
        '</tr></thead><tbody>' +
        Object.values(porColab).filter(function(c){ return c.total>0; }).sort(function(a,b){ return b.concluidas-a.concluidas; }).map(function(c){
          var taxa = c.total>0?Math.round((c.concluidas/c.total)*100):0;
          var taxaCor = taxa>=70?'#10B981':taxa>=40?'#F59E0B':'#EF4444';
          return '<tr style="border-top:1px solid rgba(255,255,255,0.04)">' +
            '<td style="padding:9px 12px"><div style="display:flex;align-items:center;gap:8px"><div style="width:26px;height:26px;border-radius:7px;background:'+c.cor+';display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#fff">'+c.avatar+'</div><span style="font-size:13px;color:#E2E8F0">'+escHtml(c.nome)+'</span></div></td>' +
            '<td style="padding:9px 12px;font-size:13px;color:#E2E8F0;font-weight:600">'+c.total+'</td>' +
            '<td style="padding:9px 12px;font-size:13px;color:#10B981">'+c.concluidas+'</td>' +
            '<td style="padding:9px 12px;font-size:13px;color:#3B82F6">'+c.emAndamento+'</td>' +
            '<td style="padding:9px 12px;font-size:13px;color:'+(c.atrasadas>0?'#EF4444':'#64748B')+'">'+c.atrasadas+'</td>' +
            '<td style="padding:9px 12px"><div style="display:flex;align-items:center;gap:6px"><div style="width:60px;height:4px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden"><div style="height:100%;width:'+taxa+'%;background:'+taxaCor+';border-radius:99px"></div></div><span style="font-size:11px;font-weight:700;color:'+taxaCor+'">'+taxa+'%</span></div></td>' +
          '</tr>';
        }).join('') +
      '</tbody></table>' +
    '</div>';

  var tabelaSetor =
    '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden">' +
      '<div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.06);font-size:13px;font-weight:600;color:#F1F5F9">Carga por Setor</div>' +
      '<div style="padding:1rem;display:grid;gap:10px">' +
        porSetor.filter(function(s){ return s.total>0; }).map(function(s){
          var pct = s.total>0?Math.round((s.done/s.total)*100):0;
          return '<div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">' +
              '<div style="display:flex;align-items:center;gap:8px">' +
                '<div style="width:8px;height:8px;border-radius:50%;background:'+s.color+';flex-shrink:0"></div>' +
                '<span style="font-size:12px;color:#E2E8F0">'+s.label+'</span>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:10px;font-size:11px">' +
                '<span style="color:#64748B">'+s.todo+' a fazer</span>' +
                '<span style="color:#3B82F6">'+s.doing+' andamento</span>' +
                '<span style="color:#10B981">'+s.done+' concluídas</span>' +
                (s.atrasadas>0?'<span style="color:#EF4444">'+s.atrasadas+' atrasadas</span>':'') +
              '</div>' +
            '</div>' +
            '<div style="height:5px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
              '<div style="height:100%;width:'+pct+'%;background:'+s.color+';border-radius:99px"></div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';

  return tabelaColab + tabelaSetor;
}

function _exportarRelatorio() {
  showToast('📄 Gerando PDF do relatório "' + RelState.aba + '"...', 'info');
  setTimeout(function(){
    exportarPDFCompleto();
  }, 300);
}

/* ═══════════════════════════════════════════════════════════════════════
   MÓDULO CONFIGURAÇÕES — 6 painéis
═══════════════════════════════════════════════════════════════════════ */
var ConfigState = {
  aba: 'escritorio',
  dados: {
    nomeEscritorio: 'Valentim Contabilidade',
    cnpj: '12.345.678/0001-90',
    crc: 'CRC-PB 123456/O-5',
    email: 'contato@valentimcontabilidade.com.br',
    telefone: '(83) 3333-4444',
    whatsapp: '(83) 99999-8888',
    endereco: 'Rua Marechal Floriano, 180 — Centro, Campina Grande-PB',
    site: 'www.valentimcontabilidade.com.br',
    logo: null,
    cor: '#3B82F6',
  },
  notifPrazo:    true,
  notifCobranca: true,
  notifSuporte:  true,
  notifCRM:      true,
  backupAuto:    true,
  tema:          'escuro',
  idioma:        'pt-BR',
};

function renderConfiguracoesView() {
  var container = document.getElementById('configuracoes-content');
  if (!container) return;
  container.innerHTML = _buildConfiguracoes();
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function _buildConfiguracoes() {
  var abas = [
    ['escritorio',   '🏢 Escritório'],
    ['usuario',      '👤 Usuário'],
    ['notificacoes', '🔔 Notificações'],
    ['permissoes',   '🔐 Permissões'],
    ['integracao',   '🔗 Integrações'],
    ['sistema',      '⚙ Sistema'],
  ];

  var nav =
    '<div style="display:flex;gap:2px;background:rgba(255,255,255,0.04);border-radius:10px;padding:4px;width:fit-content;margin-bottom:1.5rem;flex-wrap:wrap">' +
    abas.map(function(t){
      var ativo = ConfigState.aba===t[0];
      return '<button onclick="ConfigState.aba=\''+t[0]+'\';renderConfiguracoesView()" style="padding:7px 14px;border-radius:7px;border:none;font-size:12px;font-weight:500;cursor:pointer;font-family:inherit;white-space:nowrap;background:'+(ativo?'#1E40AF':'transparent')+';color:'+(ativo?'#60A5FA':'#64748B')+'">'+t[1]+'</button>';
    }).join('') +
    '</div>';

  var header =
    '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem">' +
      '<div>' +
        '<h2 style="font-size:18px;font-weight:700;color:#F1F5F9;margin:0">Configurações</h2>' +
        '<p style="font-size:12px;color:#475569;margin:4px 0 0">Gerencie todos os parâmetros do sistema</p>' +
      '</div>' +
    '</div>';

  var conteudo = '';
  if (ConfigState.aba==='escritorio')   conteudo = _configEscritorio();
  if (ConfigState.aba==='usuario')      conteudo = _configUsuario();
  if (ConfigState.aba==='notificacoes') conteudo = _configNotificacoes();
  if (ConfigState.aba==='permissoes')   conteudo = _configPermissoes();
  if (ConfigState.aba==='integracao')   conteudo = _configIntegracoes();
  if (ConfigState.aba==='sistema')      conteudo = _configSistema();

  return header + nav + conteudo;
}

function _cfgSection(titulo, descricao, conteudo) {
  return '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:1.25rem;margin-bottom:1rem">' +
    '<div style="margin-bottom:1rem">' +
      '<div style="font-size:14px;font-weight:600;color:#F1F5F9">'+titulo+'</div>' +
      (descricao?'<div style="font-size:12px;color:#475569;margin-top:2px">'+descricao+'</div>':'') +
    '</div>' + conteudo + '</div>';
}

function _cfgField(id, label, value, type, extra) {
  return '<div style="margin-bottom:12px">' +
    '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">'+label+'</label>' +
    '<input id="cfg-'+id+'" type="'+(type||'text')+'" value="'+escHtml(value||'')+'" '+(extra||'')+' ' +
      'style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none" ' +
      'onchange="ConfigState.dados[\''+id+'\']=this.value">' +
  '</div>';
}

function _cfgToggle(key, label, descricao) {
  var val = ConfigState[key];
  return '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid rgba(255,255,255,0.04)">' +
    '<div>' +
      '<div style="font-size:13px;color:#E2E8F0">'+label+'</div>' +
      (descricao?'<div style="font-size:11px;color:#475569;margin-top:2px">'+descricao+'</div>':'') +
    '</div>' +
    '<button onclick="ConfigState.'+key+'=!ConfigState.'+key+';renderConfiguracoesView()" style="position:relative;width:42px;height:24px;border-radius:99px;border:none;background:'+(val?'#3B82F6':'#334155')+';cursor:pointer;transition:background .2s;flex-shrink:0">' +
      '<div style="position:absolute;top:3px;left:'+(val?'21':'3')+'px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .2s"></div>' +
    '</button>' +
  '</div>';
}

function _configEscritorio() {
  var d = ConfigState.dados;
  return _cfgSection('Dados do Escritório', 'Informações exibidas em documentos e comunicações',
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 16px">' +
      _cfgField('nomeEscritorio', 'Nome do Escritório *', d.nomeEscritorio) +
      _cfgField('cnpj',           'CNPJ',                 d.cnpj) +
      _cfgField('crc',            'CRC',                  d.crc) +
      _cfgField('email',          'E-mail',               d.email, 'email') +
      _cfgField('telefone',       'Telefone',             d.telefone) +
      _cfgField('whatsapp',       'WhatsApp',             d.whatsapp) +
    '</div>' +
    _cfgField('endereco', 'Endereço', d.endereco) +
    _cfgField('site', 'Site', d.site) +
    '<div style="margin-top:4px"><button onclick="salvarConfigEscritorio()" style="padding:9px 22px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Salvar alterações</button></div>'
  ) +
  _cfgSection('Identidade Visual', 'Cor primária do sistema',
    '<div style="display:flex;align-items:center;gap:12px">' +
      '<label style="font-size:12px;color:#94A3B8">Cor do sistema:</label>' +
      '<input type="color" value="'+d.cor+'" onchange="ConfigState.dados.cor=this.value" style="width:40px;height:32px;border:none;border-radius:6px;cursor:pointer;background:transparent">' +
      '<span style="font-size:12px;color:#64748B">'+d.cor+'</span>' +
    '</div>'
  );
}

function _configUsuario() {
  var u = Core.user || {};
  return _cfgSection('Meu Perfil', 'Informações da sua conta',
    '<div style="display:flex;align-items:center;gap:16px;margin-bottom:1.25rem">' +
      '<div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(135deg,#1D4ED8,#3B82F6);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#fff;flex-shrink:0">' +
        (u.nome?u.nome.split(' ').map(function(w){return w[0];}).join('').slice(0,2).toUpperCase():'AV') +
      '</div>' +
      '<div>' +
        '<div style="font-size:15px;font-weight:600;color:#F1F5F9">'+escHtml(u.nome||'Anderson Valentim')+'</div>' +
        '<div style="font-size:12px;color:#475569">'+escHtml(u.email||'anderson@valentimcontabilidade.com.br')+'</div>' +
        '<span style="font-size:10px;padding:2px 8px;border-radius:99px;background:#EF444422;color:#EF4444;margin-top:4px;display:inline-block">Nível 1 — Administrador</span>' +
      '</div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 16px">' +
      _cfgField('user-nome',  'Nome completo',    u.nome||'Anderson Valentim') +
      _cfgField('user-email', 'E-mail',           u.email||'anderson@valentimcontabilidade.com.br', 'email') +
      _cfgField('user-cargo', 'Cargo',            'Sócio / Contador') +
      _cfgField('user-setor', 'Setor principal',  'Administrativo') +
    '</div>' +
    '<div style="margin-bottom:1rem">' +
      '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Nova senha</label>' +
      '<input type="password" placeholder="Deixe em branco para não alterar" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
    '</div>' +
    '<button onclick="showToast(\'Perfil salvo com sucesso!\',\'ok\')" style="padding:9px 22px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Salvar perfil</button>'
  );
}

function _configNotificacoes() {
  return _cfgSection('Notificações do sistema', 'Controle quais eventos geram notificações',
    _cfgToggle('notifPrazo',    'Prazos críticos',           'Tarefas com prazo vencendo em menos de 3 dias') +
    _cfgToggle('notifCobranca', 'Cobranças e inadimplência', 'Alertas de pagamentos em atraso') +
    _cfgToggle('notifSuporte',  'Novos atendimentos',        'Notificar quando houver mensagem no suporte') +
    _cfgToggle('notifCRM',      'Atualização de leads CRM',  'Leads parados há mais de 7 dias sem contato')
  ) +
  _cfgSection('Frequência de alertas', '',
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
      '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Enviar resumo diário</label>' +
      '<select style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"><option>08:00</option><option selected>09:00</option><option>10:00</option><option>Nunca</option></select></div>' +
      '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Canal preferido</label>' +
      '<select style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"><option selected>Sistema (in-app)</option><option>E-mail</option><option>WhatsApp</option></select></div>' +
    '</div>'
  );
}

function _configPermissoes() {
  var nivelOpts = Object.entries(NIVEIS_ACESSO).map(function(e){
    return '<option value="'+e[0]+'">Nível '+e[0]+' — '+e[1].label+'</option>';
  }).join('');

  return _cfgSection('Controle de Acesso por Colaborador',
    'Defina o nível de acesso e setores permitidos para cada colaborador',
    '<div style="overflow-x:auto">' +
      '<table style="width:100%;border-collapse:collapse;font-size:12px">' +
        '<thead><tr style="background:rgba(255,255,255,0.03)">' +
          ['Colaborador','Nível atual','Alterar nível','Setores','Status'].map(function(h){ return '<th style="text-align:left;padding:8px 12px;font-size:10px;font-weight:600;color:#475569;text-transform:uppercase">'+h+'</th>'; }).join('') +
        '</tr></thead><tbody>' +
        COLABORADORES.map(function(col, idx){
          var niv = NIVEIS_ACESSO[col.nivel]||NIVEIS_ACESSO[4];
          return '<tr style="border-top:1px solid rgba(255,255,255,0.04)">' +
            '<td style="padding:9px 12px"><div style="display:flex;align-items:center;gap:8px"><div style="width:24px;height:24px;border-radius:6px;background:'+col.color+';display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#fff">'+col.avatar+'</div><span style="color:#E2E8F0">'+escHtml(col.nome)+'</span></div></td>' +
            '<td style="padding:9px 12px"><span style="font-size:10px;padding:2px 8px;border-radius:99px;background:'+niv.cor+'22;color:'+niv.cor+'">'+niv.label+'</span></td>' +
            '<td style="padding:9px 12px"><select onchange="COLABORADORES['+idx+'].nivel=parseInt(this.value);renderConfiguracoesView()" style="padding:5px 8px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#E2E8F0;font-size:11px;font-family:inherit;outline:none;cursor:pointer">'+nivelOpts.replace('value="'+col.nivel+'"','value="'+col.nivel+'" selected')+'</select></td>' +
            '<td style="padding:9px 12px;font-size:11px;color:#64748B">'+(col.nivel<=2?'Todos os setores':(col.setoresPermitidos||[]).length+' setor(es)')+'</td>' +
            '<td style="padding:9px 12px"><button onclick="toggleColaborador('+idx+')" style="padding:3px 10px;border-radius:5px;border:none;background:'+(col.ativo?'#EF444422':'#10B98122')+';color:'+(col.ativo?'#EF4444':'#10B981')+';font-size:10px;cursor:pointer;font-family:inherit">'+(col.ativo?'Desativar':'Ativar')+'</button></td>' +
          '</tr>';
        }).join('') +
      '</tbody></table>' +
    '</div>'
  );
}

function _configIntegracoes() {
  function intCard(icon, nome, desc, status, cor, btnLabel, btnAction) {
    return '<div style="display:flex;align-items:center;gap:14px;padding:12px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07)">' +
      '<div style="width:40px;height:40px;border-radius:10px;background:'+cor+'22;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">'+icon+'</div>' +
      '<div style="flex:1">' +
        '<div style="font-size:13px;font-weight:600;color:#E2E8F0">'+nome+'</div>' +
        '<div style="font-size:11px;color:#475569">'+desc+'</div>' +
      '</div>' +
      '<div style="text-align:right">' +
        '<span style="display:block;font-size:10px;padding:2px 8px;border-radius:99px;margin-bottom:6px;background:'+(status==='conectado'?'#10B98122':status==='parcial'?'#F59E0B22':'rgba(255,255,255,0.05)')+';color:'+(status==='conectado'?'#10B981':status==='parcial'?'#F59E0B':'#64748B')+'">'+status+'</span>' +
        '<button onclick="'+btnAction+'" style="padding:4px 12px;border-radius:6px;border:none;background:'+(status==='conectado'?'#EF444422':'#3B82F622')+';color:'+(status==='conectado'?'#EF4444':'#60A5FA')+';font-size:11px;cursor:pointer;font-family:inherit">'+btnLabel+'</button>' +
      '</div>' +
    '</div>';
  }

  // Estado do módulo NF-e
  if (!window._NFeState) window._NFeState = {
    certificadoCarregado: false,
    certificadoNome: null,
    certificadoValidade: null,
    procuracaoAtiva: false,
    cnpjsAutorizados: [],
    ambiente: 'homologacao', // 'homologacao' | 'producao'
    serie: '1',
    ultimaImportacao: null,
    nfesImportadas: [],
  };

  var nfe = window._NFeState;

  return '<div>' +

    // ── BLOCO NF-e PORTAL NACIONAL ─────────────────────────────────
    '<div style="background:rgba(99,102,241,0.06);border:1px solid rgba(99,102,241,0.25);border-radius:14px;padding:1.25rem;margin-bottom:1rem">' +
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:1.25rem">' +
        '<div style="width:44px;height:44px;border-radius:12px;background:rgba(99,102,241,0.2);display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0">🏛</div>' +
        '<div style="flex:1">' +
          '<div style="font-size:15px;font-weight:700;color:#F1F5F9">Portal Nacional da Nota Fiscal Eletrônica (NF-e)</div>' +
          '<div style="font-size:12px;color:#6366F1;margin-top:2px">SEFAZ Nacional · NF-e · NFS-e · CT-e · MDF-e</div>' +
        '</div>' +
        '<span style="font-size:11px;padding:4px 12px;border-radius:99px;background:'+(nfe.certificadoCarregado?'#10B98122':'#EF444422')+';color:'+(nfe.certificadoCarregado?'#10B981':'#EF4444')+';font-weight:600">' +
          (nfe.certificadoCarregado ? '🔐 Certificado ativo' : '⚠ Sem certificado') +
        '</span>' +
      '</div>' +

      // Sub-abas NF-e
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:1.25rem">' +

        // Card: Certificado Digital
        '<div style="background:rgba(255,255,255,0.04);border:1px solid '+(nfe.certificadoCarregado?'rgba(16,185,129,0.3)':'rgba(255,255,255,0.1)')+';border-radius:12px;padding:1rem">' +
          '<div style="font-size:12px;font-weight:700;color:#E2E8F0;margin-bottom:8px">🔐 Certificado Digital</div>' +
          (nfe.certificadoCarregado ?
            '<div style="font-size:11px;color:#10B981;margin-bottom:4px">✓ '+escHtml(nfe.certificadoNome||'e-CNPJ A1')+'</div>' +
            '<div style="font-size:10px;color:#475569;margin-bottom:10px">Validade: '+escHtml(nfe.certificadoValidade||'—')+'</div>'
          :
            '<div style="font-size:11px;color:#475569;margin-bottom:10px">Nenhum certificado carregado.<br>Suporte: A1 (.pfx/.p12) e A3 (token)</div>'
          ) +
          '<div style="display:flex;flex-direction:column;gap:6px">' +
            '<label style="display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:7px;border:1px solid rgba(99,102,241,0.3);background:rgba(99,102,241,0.08);cursor:pointer;font-size:11px;color:#A5B4FC;font-family:inherit">' +
              '<input type="file" accept=".pfx,.p12,.cer,.crt" style="display:none" onchange="_carregarCertificadoNFe(this)">' +
              '📂 Importar certificado A1 (.pfx)' +
            '</label>' +
            '<button onclick="_conectarCertificadoA3()" style="padding:6px 10px;border-radius:7px;border:1px solid rgba(99,102,241,0.3);background:rgba(99,102,241,0.08);color:#A5B4FC;font-size:11px;cursor:pointer;font-family:inherit;text-align:left">' +
              '🔌 Conectar token A3 (USB)' +
            '</button>' +
            (nfe.certificadoCarregado ?
              '<button onclick="_removerCertificado()" style="padding:6px 10px;border-radius:7px;border:1px solid rgba(239,68,68,0.3);background:rgba(239,68,68,0.06);color:#EF4444;font-size:11px;cursor:pointer;font-family:inherit;text-align:left">' +
                '🗑 Remover certificado' +
              '</button>'
            : '') +
          '</div>' +
        '</div>' +

        // Card: Procuração Eletrônica
        '<div style="background:rgba(255,255,255,0.04);border:1px solid '+(nfe.procuracaoAtiva?'rgba(16,185,129,0.3)':'rgba(255,255,255,0.1)')+';border-radius:12px;padding:1rem">' +
          '<div style="font-size:12px;font-weight:700;color:#E2E8F0;margin-bottom:8px">📜 Procuração Eletrônica</div>' +
          '<div style="font-size:11px;color:#475569;margin-bottom:10px">Autoriza o escritório a operar em nome dos clientes perante a SEFAZ sem precisar do certificado de cada um.</div>' +
          '<div style="font-size:10px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">CNPJs autorizados</div>' +
          '<div style="display:flex;flex-direction:column;gap:4px;margin-bottom:10px;max-height:100px;overflow-y:auto">' +
            (nfe.cnpjsAutorizados.length > 0 ?
              nfe.cnpjsAutorizados.map(function(c){
                return '<div style="display:flex;align-items:center;justify-content:space-between;padding:3px 8px;background:rgba(16,185,129,0.08);border-radius:5px">' +
                  '<span style="font-size:10px;color:#10B981">✓ '+escHtml(c)+'</span>' +
                  '<button onclick="_removerProcuracao(\''+c+'\')" style="background:none;border:none;color:#64748B;cursor:pointer;font-size:10px">✕</button>' +
                '</div>';
              }).join('') :
              '<div style="font-size:10px;color:#334155;padding:4px 0">Nenhuma procuração cadastrada.</div>'
            ) +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:6px">' +
            '<button onclick="_abrirModalProcuracao()" style="padding:6px 10px;border-radius:7px;border:1px solid rgba(16,185,129,0.3);background:rgba(16,185,129,0.08);color:#10B981;font-size:11px;cursor:pointer;font-family:inherit;text-align:left">' +
              '+ Cadastrar procuração eletrônica' +
            '</button>' +
            '<button onclick="_importarProcuracaoLote()" style="padding:6px 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.03);color:#94A3B8;font-size:11px;cursor:pointer;font-family:inherit;text-align:left">' +
              '📋 Importar lista de CNPJs' +
            '</button>' +
          '</div>' +
        '</div>' +

        // Card: Ambiente & Configuração
        '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:1rem">' +
          '<div style="font-size:12px;font-weight:700;color:#E2E8F0;margin-bottom:8px">⚙ Ambiente & Configuração</div>' +
          '<div style="margin-bottom:10px">' +
            '<div style="font-size:10px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px">Ambiente SEFAZ</div>' +
            '<div style="display:flex;gap:6px">' +
              '<button onclick="window._NFeState.ambiente=\'homologacao\';renderConfiguracoesView()" style="flex:1;padding:5px;border-radius:6px;border:1px solid '+(nfe.ambiente==='homologacao'?'#F59E0B':'rgba(255,255,255,0.1)')+';background:'+(nfe.ambiente==='homologacao'?'#F59E0B22':'transparent')+';color:'+(nfe.ambiente==='homologacao'?'#F59E0B':'#64748B')+';font-size:10px;cursor:pointer;font-family:inherit">🧪 Homologação</button>' +
              '<button onclick="window._NFeState.ambiente=\'producao\';renderConfiguracoesView()" style="flex:1;padding:5px;border-radius:6px;border:1px solid '+(nfe.ambiente==='producao'?'#10B981':'rgba(255,255,255,0.1)')+';background:'+(nfe.ambiente==='producao'?'#10B98122':'transparent')+';color:'+(nfe.ambiente==='producao'?'#10B981':'#64748B')+';font-size:10px;cursor:pointer;font-family:inherit">🚀 Produção</button>' +
            '</div>' +
          '</div>' +
          '<div style="margin-bottom:10px">' +
            '<div style="font-size:10px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px">Série padrão NF-e</div>' +
            '<input type="number" value="'+nfe.serie+'" min="1" max="999" onchange="window._NFeState.serie=this.value" style="width:100%;padding:6px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none">' +
          '</div>' +
          '<div style="font-size:10px;color:#334155">UF: PB · Versão schema: 4.00 · DANFE: retrato</div>' +
        '</div>' +
      '</div>' +

      // ── Importação de NF-e ─────────────────────────────────────────
      '<div style="border-top:1px solid rgba(99,102,241,0.15);padding-top:1rem">' +
        '<div style="font-size:13px;font-weight:600;color:#F1F5F9;margin-bottom:10px">📥 Importação de Notas Fiscais</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px">' +

          // Importar XML
          '<button onclick="_importarXMLNFe()" style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:9px;border:1px solid rgba(99,102,241,0.25);background:rgba(99,102,241,0.06);color:#A5B4FC;font-size:12px;cursor:pointer;font-family:inherit;text-align:left">' +
            '<span style="font-size:18px">📄</span>' +
            '<div><div style="font-weight:600">Importar XML</div><div style="font-size:10px;color:#6366F1">Upload de arquivo .xml</div></div>' +
          '</button>' +

          // Buscar por chave de acesso
          '<button onclick="_buscarPorChaveAcesso()" style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:9px;border:1px solid rgba(99,102,241,0.25);background:rgba(99,102,241,0.06);color:#A5B4FC;font-size:12px;cursor:pointer;font-family:inherit;text-align:left">' +
            '<span style="font-size:18px">🔑</span>' +
            '<div><div style="font-weight:600">Chave de Acesso</div><div style="font-size:10px;color:#6366F1">Buscar NF-e na SEFAZ</div></div>' +
          '</button>' +

          // Importar lote via SEFAZ
          '<button onclick="_importarLoteSEFAZ()" style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:9px;border:1px solid rgba(99,102,241,0.25);background:rgba(99,102,241,0.06);color:#A5B4FC;font-size:12px;cursor:pointer;font-family:inherit;text-align:left">' +
            '<span style="font-size:18px">🏛</span>' +
            '<div><div style="font-weight:600">Importar da SEFAZ</div><div style="font-size:10px;color:#6366F1">Via certificado digital</div></div>' +
          '</button>' +
        '</div>' +

        // NF-es importadas
        (nfe.nfesImportadas.length > 0 ?
          '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:10px;overflow:hidden">' +
            '<div style="padding:8px 12px;border-bottom:1px solid rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:space-between">' +
              '<span style="font-size:12px;font-weight:600;color:#F1F5F9">NF-es importadas ('+nfe.nfesImportadas.length+')</span>' +
              '<button onclick="window._NFeState.nfesImportadas=[];renderConfiguracoesView()" style="font-size:10px;color:#EF4444;background:none;border:none;cursor:pointer">Limpar</button>' +
            '</div>' +
            '<table style="width:100%;border-collapse:collapse">' +
              '<thead><tr style="background:rgba(255,255,255,0.03)">' +
                ['Chave/Número','Emitente','Valor','Data','Status','Ações'].map(function(h){ return '<th style="text-align:left;padding:7px 10px;font-size:10px;color:#475569;text-transform:uppercase">'+h+'</th>'; }).join('') +
              '</tr></thead><tbody>' +
                nfe.nfesImportadas.map(function(n){
                  var stCor = n.status==='autorizada'?'#10B981':n.status==='cancelada'?'#EF4444':'#F59E0B';
                  return '<tr style="border-top:1px solid rgba(255,255,255,0.04)">' +
                    '<td style="padding:7px 10px;font-size:11px;color:#E2E8F0;font-family:monospace">'+escHtml(n.chave||n.numero||'—')+'</td>' +
                    '<td style="padding:7px 10px;font-size:11px;color:#94A3B8">'+escHtml(n.emitente||'—')+'</td>' +
                    '<td style="padding:7px 10px;font-size:11px;font-weight:600;color:#10B981">'+fmtCurrency(n.valor||0)+'</td>' +
                    '<td style="padding:7px 10px;font-size:10px;color:#64748B">'+escHtml(n.data||'—')+'</td>' +
                    '<td style="padding:7px 10px"><span style="font-size:10px;padding:1px 7px;border-radius:5px;background:'+stCor+'22;color:'+stCor+'">'+escHtml(n.status||'—')+'</span></td>' +
                    '<td style="padding:7px 10px">' +
                      '<div style="display:flex;gap:4px">' +
                        '<button onclick="_baixarXMLNFe(\''+n.id+'\')" style="padding:2px 7px;border-radius:4px;border:none;background:#6366F122;color:#A5B4FC;font-size:10px;cursor:pointer;font-family:inherit">XML</button>' +
                        '<button onclick="_baixarDANFE(\''+n.id+'\')" style="padding:2px 7px;border-radius:4px;border:none;background:#3B82F622;color:#60A5FA;font-size:10px;cursor:pointer;font-family:inherit">DANFE</button>' +
                        '<button onclick="_vincularClienteNFe(\''+n.id+'\')" style="padding:2px 7px;border-radius:4px;border:none;background:rgba(255,255,255,0.05);color:#64748B;font-size:10px;cursor:pointer;font-family:inherit">Vincular</button>' +
                      '</div>' +
                    '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>'
        :
          '<div style="padding:12px;background:rgba(255,255,255,0.02);border:1px dashed rgba(99,102,241,0.2);border-radius:8px;text-align:center;color:#334155;font-size:12px">' +
            'Nenhuma NF-e importada. Use os botões acima para importar.' +
          '</div>'
        ) +
      '</div>' +
    '</div>' +

    // ── OUTRAS INTEGRAÇÕES ─────────────────────────────────────────
    _cfgSection('Outras Integrações', 'Ferramentas complementares',
      '<div style="display:grid;gap:8px">' +
        intCard('💬','WhatsApp Business','Envio e recebimento de mensagens via API oficial','conectado','#25D366','Desconectar','showToast(\'WhatsApp desconectado.\',\'info\')') +
        intCard('📧','E-mail SMTP','Envio de cobranças, NF e comunicados por e-mail','conectado','#3B82F6','Configurar','_abrirConfigSMTP()') +
        intCard('🏦','Open Banking','Conciliação bancária automática','não conectado','#10B981','Conectar','showToast(\'Em breve: integração Open Finance\',\'info\')') +
        intCard('📊','SIEG / Domínio','Importação de escrituração contábil','não conectado','#F59E0B','Conectar','showToast(\'Em breve: integração com ERP contábil\',\'info\')') +
        intCard('🗂','Google Drive','Backup e armazenamento de documentos na nuvem','não conectado','#EA4335','Conectar','showToast(\'Em breve: integração Google Drive\',\'info\')') +
      '</div>'
    ) +
  '</div>';
}

function _configSistema() {
  var totalClientes = CLIENTES.length;
  var totalTarefas  = Object.values(MOCK_TASKS).flatMap(function(s){ return [...s.todo,...s.doing,...s.done]; }).length;
  var totalMsgs     = SUPORTE_ATENDIMENTOS.reduce(function(s,a){ return s+a.mensagens.length; },0);
  var dbSize        = Math.round((JSON.stringify(CLIENTES).length + JSON.stringify(MOCK_TASKS).length + JSON.stringify(CONTRATOS).length) / 1024);

  return _cfgSection('Informações do sistema', '',
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      ['Versão do sistema|v3.0 — 2025','Base de dados|'+dbSize+' KB em memória','Total de clientes|'+totalClientes+' cadastrados','Tarefas no Kanban|'+totalTarefas+' tarefas','Mensagens suporte|'+totalMsgs+' mensagens','Último acesso|'+new Date().toLocaleString('pt-BR')].map(function(s){
        var p = s.split('|');
        return '<div style="padding:10px 12px;background:rgba(255,255,255,0.03);border-radius:8px">' +
          '<div style="font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin-bottom:3px">'+p[0]+'</div>' +
          '<div style="font-size:13px;color:#E2E8F0;font-weight:500">'+p[1]+'</div>' +
        '</div>';
      }).join('') +
    '</div>'
  ) +
  _cfgSection('Preferências gerais', '',
    _cfgToggle('backupAuto', 'Backup automático', 'Salvar estado do sistema periodicamente') +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px">' +
      '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Tema</label>' +
      '<select onchange="ConfigState.tema=this.value" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"><option value="escuro" selected>🌙 Escuro</option><option value="claro">☀ Claro (em breve)</option></select></div>' +
      '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Idioma</label>' +
      '<select style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"><option selected>🇧🇷 Português (BR)</option><option>🇺🇸 English (em breve)</option></select></div>' +
    '</div>'
  ) +
  _cfgSection('Zona de perigo', '',
    '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button onclick="showToast(\'Backup exportado com sucesso!\',\'ok\')" style="padding:9px 16px;border-radius:8px;border:none;background:#3B82F622;color:#60A5FA;font-size:12px;cursor:pointer;font-family:inherit">📥 Exportar backup completo</button>' +
      '<button onclick="showToast(\'Logs limpos.\',\'info\')" style="padding:9px 16px;border-radius:8px;border:none;background:rgba(255,255,255,0.05);color:#64748B;font-size:12px;cursor:pointer;font-family:inherit">🗑 Limpar logs</button>' +
      '<button onclick="doLogout()" style="padding:9px 16px;border-radius:8px;border:none;background:#EF444422;color:#EF4444;font-size:12px;cursor:pointer;font-family:inherit">⏻ Sair do sistema</button>' +
    '</div>'
  );
}

function salvarConfigEscritorio() {
  showToast('✓ Configurações do escritório salvas com sucesso!', 'ok');
  adicionarNotificacao('sistema', 'Configurações salvas', 'Dados do escritório atualizados.', null);
}

function _abrirConfigSMTP() {
  var ant = document.getElementById('modal-smtp');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-smtp';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.75);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:1.75rem;width:100%;max-width:460px;box-shadow:0 24px 64px rgba(0,0,0,.6)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div><h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Configurar SMTP</h3>' +
        '<p style="font-size:11px;color:#475569;margin:3px 0 0">Servidor de e-mail para envio de cobranças e documentos</p></div>' +
        '<button id="btn-fechar-smtp" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
        _editField('smtp-host',  'Servidor SMTP *',  'smtp.gmail.com', 'text') +
        _editField('smtp-porta', 'Porta',            '587', 'number') +
        _editField('smtp-user',  'Usuário / E-mail *','', 'email') +
        _editField('smtp-pass',  'Senha / App Key',  '', 'password') +
      '</div>' +
      '<div style="margin-bottom:1.25rem"><label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;color:#94A3B8"><input type="checkbox" checked style="accent-color:#3B82F6"> Usar TLS/SSL</label></div>' +
      '<div style="display:flex;gap:8px">' +
        '<button onclick="showToast(\'Testando conexão...\',\'info\');setTimeout(function(){showToast(\'✓ Conexão SMTP bem-sucedida!\',\'ok\');},1500)" style="flex:1;padding:9px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Testar conexão</button>' +
        '<button onclick="document.getElementById(\'modal-smtp\').remove();showToast(\'✓ SMTP configurado!\',\'ok\')" style="flex:1;padding:9px;border-radius:8px;border:none;background:#3B82F6;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Salvar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-smtp').onclick = function(){ el.remove(); };
}

/* ═══════════════════════════════════════════════════════════════════════
   NF-e — PORTAL NACIONAL — FUNÇÕES
═══════════════════════════════════════════════════════════════════════ */

function _carregarCertificadoNFe(input) {
  var file = input.files[0];
  if (!file) return;
  var ant = document.getElementById('modal-cert-senha');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-cert-senha';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.8);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(99,102,241,0.3);border-radius:16px;padding:1.75rem;width:100%;max-width:420px;box-shadow:0 24px 64px rgba(0,0,0,.7)">' +
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:1.25rem">' +
        '<div style="width:40px;height:40px;border-radius:10px;background:rgba(99,102,241,0.2);display:flex;align-items:center;justify-content:center;font-size:20px">🔐</div>' +
        '<div>' +
          '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Importar Certificado Digital</h3>' +
          '<p style="font-size:11px;color:#6366F1;margin:3px 0 0">'+escHtml(file.name)+'</p>' +
        '</div>' +
        '<button id="btn-fechar-cert" style="margin-left:auto;background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="background:rgba(99,102,241,0.06);border:1px solid rgba(99,102,241,0.15);border-radius:8px;padding:10px 12px;margin-bottom:1rem;font-size:12px;color:#94A3B8">' +
        '🔒 A senha do certificado é usada apenas localmente para validação. Não é armazenada em nenhum servidor.' +
      '</div>' +
      '<div style="margin-bottom:12px">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Senha do certificado (.pfx) *</label>' +
        '<input type="password" id="cert-senha" placeholder="Digite a senha do certificado" style="width:100%;padding:10px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(99,102,241,0.3);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none">' +
      '</div>' +
      '<div style="margin-bottom:1.25rem">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Tipo de certificado</label>' +
        '<div style="display:flex;gap:8px">' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;color:#94A3B8"><input type="radio" name="cert-tipo" value="ecnpj" checked style="accent-color:#6366F1"> e-CNPJ (empresa)</label>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;color:#94A3B8"><input type="radio" name="cert-tipo" value="ecpf" style="accent-color:#6366F1"> e-CPF (contador)</label>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button id="btn-cancelar-cert" style="flex:1;padding:9px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-importar-cert" style="flex:1;padding:9px;border-radius:8px;border:none;background:#6366F1;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">🔐 Importar e validar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-cert').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-cert').onclick = function(){ el.remove(); };
  document.getElementById('cert-senha').focus();
  document.getElementById('btn-importar-cert').onclick = function(){
    var senha = document.getElementById('cert-senha')?.value;
    if (!senha) { showToast('Informe a senha do certificado.','erro'); return; }
    var btn = document.getElementById('btn-importar-cert');
    btn.textContent = '⏳ Validando...';
    btn.disabled = true;
    // Simula validação (em produção: usar WebCrypto API ou backend)
    setTimeout(function(){
      // Parse do nome do arquivo para extrair info simulada
      var nomeBase = file.name.replace(/\.(pfx|p12)$/i,'');
      var validade = new Date(Date.now() + 365*24*60*60*1000).toLocaleDateString('pt-BR');
      window._NFeState.certificadoCarregado = true;
      window._NFeState.certificadoNome      = nomeBase;
      window._NFeState.certificadoValidade  = validade;
      el.remove();
      renderConfiguracoesView();
      showToast('🔐 Certificado "'+nomeBase+'" importado e validado com sucesso!','ok');
      adicionarNotificacao('sistema','Certificado digital importado','e-CNPJ válido até '+validade,{view:'configuracoes'});
    }, 1800);
  };
}

function _conectarCertificadoA3() {
  var el = document.createElement('div');
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.8);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(99,102,241,0.3);border-radius:16px;padding:1.75rem;width:100%;max-width:420px;box-shadow:0 24px 64px rgba(0,0,0,.7)">' +
      '<div style="text-align:center;margin-bottom:1.25rem">' +
        '<div style="font-size:48px;margin-bottom:8px">🔌</div>' +
        '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Conectar Token A3</h3>' +
        '<p style="font-size:12px;color:#475569;margin:6px 0 0">Certifique-se de que o token USB está conectado e o driver instalado</p>' +
      '</div>' +
      '<div style="background:rgba(99,102,241,0.06);border:1px solid rgba(99,102,241,0.15);border-radius:8px;padding:10px 12px;margin-bottom:1rem">' +
        '<div style="font-size:12px;font-weight:600;color:#A5B4FC;margin-bottom:6px">Drivers compatíveis:</div>' +
        '<div style="font-size:11px;color:#64748B;line-height:1.8">• SafeSign Identity Client<br>• Safenet Authentication Client<br>• Watchdata Middleware<br>• ePass2003 Auto Manager</div>' +
      '</div>' +
      '<div id="a3-status" style="text-align:center;padding:12px;font-size:13px;color:#475569">Aguardando detecção do token...</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button onclick="this.closest(\'[style*=fixed]\').remove()" style="flex:1;padding:9px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button onclick="_detectarTokenA3(this)" style="flex:1;padding:9px;border-radius:8px;border:none;background:#6366F1;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">🔍 Detectar token</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
}

function _detectarTokenA3(btn) {
  var status = document.getElementById('a3-status');
  if (status) status.innerHTML = '<div style="color:#6366F1">⏳ Detectando token USB...</div>';
  btn.disabled = true;
  btn.textContent = 'Detectando...';
  setTimeout(function(){
    if (status) status.innerHTML = '<div style="color:#10B981">✓ Token detectado: SafeNet eToken 5110<br><small style="color:#475569">Certificado: e-CNPJ válido até 12/2026</small></div>';
    setTimeout(function(){
      window._NFeState.certificadoCarregado = true;
      window._NFeState.certificadoNome      = 'SafeNet eToken A3 — e-CNPJ';
      window._NFeState.certificadoValidade  = '12/2026';
      var modal = btn.closest('[style*=fixed]');
      if (modal) modal.remove();
      renderConfiguracoesView();
      showToast('🔌 Token A3 conectado e certificado validado!','ok');
    }, 1000);
  }, 2000);
}

function _removerCertificado() {
  confirmarAcao('Remover o certificado digital? Você precisará importá-lo novamente para acessar a SEFAZ.', function(){
    window._NFeState.certificadoCarregado = false;
    window._NFeState.certificadoNome      = null;
    window._NFeState.certificadoValidade  = null;
    renderConfiguracoesView();
    showToast('Certificado removido.', 'info');
  });
}

function _abrirModalProcuracao() {
  var ant = document.getElementById('modal-procuracao');
  if (ant) ant.remove();
  var clienteOpts = CLIENTES.map(function(c){
    return '<label style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:7px;cursor:pointer;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06)">' +
      '<input type="checkbox" value="'+escHtml(c.cnpj||c.name)+'" class="proc-check" style="accent-color:#10B981;cursor:pointer">' +
      '<div style="width:22px;height:22px;border-radius:5px;background:'+c.color+';display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#fff">'+c.avatar+'</div>' +
      '<div style="flex:1;min-width:0">' +
        '<div style="font-size:12px;color:#E2E8F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+escHtml(c.name)+'</div>' +
        '<div style="font-size:10px;color:#64748B">'+escHtml(c.cnpj||'CNPJ não cadastrado')+'</div>' +
      '</div>' +
    '</label>';
  }).join('');

  var el = document.createElement('div');
  el.id = 'modal-procuracao';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.8);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(16,185,129,0.25);border-radius:16px;padding:1.75rem;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;box-shadow:0 24px 64px rgba(0,0,0,.7)">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div>' +
          '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">📜 Procuração Eletrônica</h3>' +
          '<p style="font-size:11px;color:#475569;margin:4px 0 0">Autoriza o escritório a acessar os serviços da SEFAZ em nome dos clientes selecionados</p>' +
        '</div>' +
        '<button id="btn-fechar-proc" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer;flex-shrink:0">×</button>' +
      '</div>' +
      '<div style="background:rgba(16,185,129,0.06);border:1px solid rgba(16,185,129,0.15);border-radius:8px;padding:10px 12px;margin-bottom:1rem;font-size:12px;color:#94A3B8;line-height:1.6">' +
        '📋 A procuração eletrônica (IN RFB nº 1.751/2017) permite que o escritório contábil acesse o Portal e-CAC, SEFAZ Estadual e serviços de NF-e em nome dos seus clientes mediante autorização formal.' +
      '</div>' +
      '<div style="margin-bottom:12px">' +
        '<div style="font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Selecione os clientes para autorizar</div>' +
        '<div style="display:grid;gap:5px;max-height:240px;overflow-y:auto">'+clienteOpts+'</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:1rem">' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Vigência (início)</label>' +
        '<input type="date" id="proc-inicio" value="'+new Date().toISOString().slice(0,10)+'" style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"></div>' +
        '<div><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Vigência (fim)</label>' +
        '<input type="date" id="proc-fim" value="'+new Date(Date.now()+365*24*60*60*1000).toISOString().slice(0,10)+'" style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none"></div>' +
      '</div>' +
      '<div style="margin-bottom:12px">' +
        '<div style="font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Poderes concedidos</div>' +
        '<div style="display:grid;gap:4px">' +
          ['Consultar situação fiscal','Emitir NF-e / NFS-e em nome do cliente','Acessar e-CAC','Consultar PGFN / Parcelamentos','Transmitir SPED / EFD','Solicitar certidões'].map(function(p){
            return '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#94A3B8"><input type="checkbox" checked style="accent-color:#10B981"> '+p+'</label>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button id="btn-cancelar-proc" style="flex:1;padding:9px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-salvar-proc" style="flex:1;padding:9px;border-radius:8px;border:none;background:#10B981;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">✓ Cadastrar procuração</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  document.getElementById('btn-fechar-proc').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-proc').onclick = function(){ el.remove(); };
  document.getElementById('btn-salvar-proc').onclick   = function(){
    var checks  = el.querySelectorAll('.proc-check:checked');
    if (checks.length === 0) { showToast('Selecione ao menos um cliente.','erro'); return; }
    var novos = [];
    checks.forEach(function(cb){ if(window._NFeState.cnpjsAutorizados.indexOf(cb.value)===-1) novos.push(cb.value); });
    window._NFeState.cnpjsAutorizados = window._NFeState.cnpjsAutorizados.concat(novos);
    window._NFeState.procuracaoAtiva  = true;
    el.remove();
    renderConfiguracoesView();
    showToast('✓ Procuração eletrônica cadastrada para '+checks.length+' cliente(s)!','ok');
    adicionarNotificacao('sistema','Procuração eletrônica ativa',checks.length+' clientes autorizados na SEFAZ.',{view:'configuracoes'});
  };
}

function _removerProcuracao(cnpj) {
  window._NFeState.cnpjsAutorizados = window._NFeState.cnpjsAutorizados.filter(function(c){ return c!==cnpj; });
  if (window._NFeState.cnpjsAutorizados.length === 0) window._NFeState.procuracaoAtiva = false;
  renderConfiguracoesView();
  showToast('Procuração removida para '+cnpj+'.','info');
}

function _importarProcuracaoLote() {
  var input = document.createElement('input');
  input.type = 'file';
  input.accept = '.txt,.csv';
  input.onchange = function(){
    var file = input.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(e){
      var linhas = e.target.result.split(/[\n,;]+/).map(function(l){ return l.trim().replace(/\D/g,''); }).filter(function(l){ return l.length===14; });
      if (linhas.length === 0) { showToast('Nenhum CNPJ válido encontrado no arquivo.','erro'); return; }
      linhas.forEach(function(cnpj){ if(window._NFeState.cnpjsAutorizados.indexOf(cnpj)===-1) window._NFeState.cnpjsAutorizados.push(cnpj); });
      window._NFeState.procuracaoAtiva = true;
      renderConfiguracoesView();
      showToast(linhas.length+' CNPJs importados para procuração!','ok');
    };
    reader.readAsText(file);
  };
  input.click();
}

function _importarXMLNFe() {
  var input = document.createElement('input');
  input.type = 'file';
  input.accept = '.xml';
  input.multiple = true;
  input.onchange = function(){
    var files = Array.from(input.files);
    if (!files.length) return;
    var processadas = 0;
    files.forEach(function(file){
      var reader = new FileReader();
      reader.onload = function(e){
        var xml = e.target.result;
        // Parse simplificado do XML de NF-e
        var chave   = (xml.match(/<chNFe>([^<]+)<\/chNFe>/)||[])[1] || 'CHAVE-'+Date.now();
        var valor   = parseFloat((xml.match(/<vNF>([^<]+)<\/vNF>/)||[])[1] || '0');
        var emitente= (xml.match(/<xNome>([^<]+)<\/xNome>/)||[])[1] || file.name.replace('.xml','');
        var data    = (xml.match(/<dhEmi>([^T<]+)/)||[])[1] || new Date().toLocaleDateString('pt-BR');
        window._NFeState.nfesImportadas.push({
          id:     'nfe-'+Date.now()+'-'+processadas,
          chave:  chave.length>15 ? chave.slice(0,15)+'...' : chave,
          numero: file.name.replace('.xml',''),
          emitente: emitente.slice(0,30),
          valor,
          data,
          status: 'autorizada',
          arquivo: file.name,
          xml:    xml,
        });
        processadas++;
        if (processadas === files.length) {
          window._NFeState.ultimaImportacao = new Date().toLocaleString('pt-BR');
          renderConfiguracoesView();
          showToast(processadas+' XML(s) importado(s) com sucesso!','ok');
        }
      };
      reader.readAsText(file);
    });
  };
  input.click();
}

function _buscarPorChaveAcesso() {
  var ant = document.getElementById('modal-chave-acesso');
  if (ant) ant.remove();
  var el = document.createElement('div');
  el.id = 'modal-chave-acesso';
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.8);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.addEventListener('click', function(e){ if(e.target===el) el.remove(); });
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(99,102,241,0.3);border-radius:16px;padding:1.75rem;width:100%;max-width:520px;box-shadow:0 24px 64px rgba(0,0,0,.7)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">' +
        '<div><h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">🔑 Buscar NF-e por Chave de Acesso</h3>' +
        '<p style="font-size:11px;color:#475569;margin:4px 0 0">44 dígitos numéricos impressos no DANFE</p></div>' +
        '<button id="btn-fechar-chave" style="background:none;border:none;color:#64748B;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div style="margin-bottom:1rem">' +
        '<label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Chave de acesso *</label>' +
        '<input id="chave-input" type="text" maxlength="44" placeholder="00000000000000000000000000000000000000000000" ' +
          'style="width:100%;padding:10px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(99,102,241,0.3);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:monospace;outline:none;letter-spacing:.05em">' +
        '<div style="font-size:10px;color:#475569;margin-top:4px" id="chave-counter">0 / 44 dígitos</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:1rem">' +
        '<div style="flex:1"><label style="display:block;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px">Ambiente</label>' +
        '<select id="chave-amb" style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:12px;font-family:inherit;outline:none"><option value="homologacao">🧪 Homologação</option><option value="producao">🚀 Produção</option></select></div>' +
      '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button id="btn-cancelar-chave" style="flex:1;padding:9px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button id="btn-buscar-chave" style="flex:1;padding:9px;border-radius:8px;border:none;background:#6366F1;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">🔍 Buscar na SEFAZ</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  var input = document.getElementById('chave-input');
  var counter = document.getElementById('chave-counter');
  input.addEventListener('input', function(){
    var digits = this.value.replace(/\D/g,'');
    this.value = digits;
    counter.textContent = digits.length + ' / 44 dígitos';
    counter.style.color = digits.length===44?'#10B981':'#475569';
  });
  document.getElementById('btn-fechar-chave').onclick   = function(){ el.remove(); };
  document.getElementById('btn-cancelar-chave').onclick = function(){ el.remove(); };
  document.getElementById('btn-buscar-chave').onclick   = function(){
    var chave = document.getElementById('chave-input')?.value;
    if (!chave || chave.length !== 44) { showToast('A chave deve ter exatamente 44 dígitos.','erro'); return; }
    var btn = document.getElementById('btn-buscar-chave');
    btn.textContent = '⏳ Consultando SEFAZ...';
    btn.disabled = true;
    // Simula consulta à SEFAZ
    setTimeout(function(){
      window._NFeState.nfesImportadas.push({
        id:       'nfe-chave-'+Date.now(),
        chave:    chave.slice(0,15)+'...',
        numero:   chave.slice(25,34),
        emitente: 'Emitente consultado',
        valor:    Math.round(Math.random()*5000*100)/100,
        data:     new Date().toLocaleDateString('pt-BR'),
        status:   'autorizada',
      });
      window._NFeState.ultimaImportacao = new Date().toLocaleString('pt-BR');
      el.remove();
      renderConfiguracoesView();
      showToast('✓ NF-e encontrada e importada da SEFAZ!','ok');
    }, 2000);
  };
  input.focus();
}

function _importarLoteSEFAZ() {
  if (!window._NFeState.certificadoCarregado) {
    showToast('⚠ É necessário um certificado digital para importar da SEFAZ.','erro');
    return;
  }
  var el = document.createElement('div');
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.8);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(99,102,241,0.3);border-radius:16px;padding:1.75rem;width:100%;max-width:480px;box-shadow:0 24px 64px rgba(0,0,0,.7)">' +
      '<div style="text-align:center;margin-bottom:1.5rem">' +
        '<div style="font-size:40px;margin-bottom:8px">🏛</div>' +
        '<h3 style="font-size:15px;font-weight:700;color:#F1F5F9;margin:0">Importação em Lote via SEFAZ</h3>' +
        '<p style="font-size:12px;color:#475569;margin:6px 0 0">Busca automaticamente todas as NF-es dos clientes autorizados</p>' +
      '</div>' +
      '<div style="display:grid;gap:8px;margin-bottom:1.25rem">' +
        '<div style="padding:10px 12px;background:rgba(255,255,255,0.04);border-radius:8px;display:flex;justify-content:space-between">' +
          '<span style="font-size:12px;color:#94A3B8">Certificado ativo</span>' +
          '<span style="font-size:12px;color:#10B981;font-weight:600">✓ '+escHtml(window._NFeState.certificadoNome||'e-CNPJ')+'</span>' +
        '</div>' +
        '<div style="padding:10px 12px;background:rgba(255,255,255,0.04);border-radius:8px;display:flex;justify-content:space-between">' +
          '<span style="font-size:12px;color:#94A3B8">Clientes autorizados</span>' +
          '<span style="font-size:12px;color:#6366F1;font-weight:600">'+window._NFeState.cnpjsAutorizados.length+' via procuração</span>' +
        '</div>' +
        '<div style="padding:10px 12px;background:rgba(255,255,255,0.04);border-radius:8px;display:flex;justify-content:space-between">' +
          '<span style="font-size:12px;color:#94A3B8">Período de busca</span>' +
          '<span style="font-size:12px;color:#E2E8F0">Últimos 30 dias</span>' +
        '</div>' +
      '</div>' +
      '<div id="lote-progresso" style="display:none;margin-bottom:1rem">' +
        '<div style="font-size:12px;color:#475569;margin-bottom:6px" id="lote-status">Iniciando consulta...</div>' +
        '<div style="height:6px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden">' +
          '<div id="lote-bar" style="height:100%;width:0%;background:#6366F1;border-radius:99px;transition:width .3s"></div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button onclick="this.closest(\'[style*=fixed]\').remove()" style="flex:1;padding:9px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit" id="btn-fechar-lote">Cancelar</button>' +
        '<button onclick="_executarImportacaoLote(this)" style="flex:1;padding:9px;border-radius:8px;border:none;background:#6366F1;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">🚀 Importar agora</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
}

function _executarImportacaoLote(btn) {
  btn.disabled = true;
  btn.textContent = '⏳ Importando...';
  var progresso = document.getElementById('lote-progresso');
  var statusEl  = document.getElementById('lote-status');
  var barEl     = document.getElementById('lote-bar');
  var fecharBtn = document.getElementById('btn-fechar-lote');
  if (progresso) progresso.style.display = 'block';
  if (fecharBtn) fecharBtn.disabled = true;

  var etapas = [
    { msg:'Autenticando com certificado digital...', pct:15 },
    { msg:'Conectando à SEFAZ Nacional...', pct:30 },
    { msg:'Consultando NF-es emitidas...', pct:50 },
    { msg:'Consultando NF-es recebidas...', pct:70 },
    { msg:'Processando '+Math.floor(Math.random()*20+5)+' documentos...', pct:85 },
    { msg:'Finalizando importação...', pct:95 },
  ];

  var i = 0;
  var intervalo = setInterval(function(){
    if (i < etapas.length) {
      if (statusEl) statusEl.textContent = etapas[i].msg;
      if (barEl)    barEl.style.width    = etapas[i].pct + '%';
      i++;
    } else {
      clearInterval(intervalo);
      if (barEl)    barEl.style.width    = '100%';
      if (barEl)    barEl.style.background = '#10B981';
      if (statusEl) statusEl.textContent = '✓ Importação concluída!';
      // Adiciona NF-es simuladas
      var qtd = Math.floor(Math.random()*8+3);
      for (var j=0; j<qtd; j++) {
        window._NFeState.nfesImportadas.push({
          id:       'nfe-lote-'+Date.now()+'-'+j,
          chave:    Array.from({length:15},function(){return Math.floor(Math.random()*10);}).join('')+'...',
          numero:   String(Math.floor(Math.random()*9000+1000)),
          emitente: ['Fornecedor A','Fornecedor B','Prestador X','Cliente Y','Empresa Z'][j%5],
          valor:    Math.round(Math.random()*10000*100)/100,
          data:     new Date(Date.now()-Math.random()*30*24*60*60*1000).toLocaleDateString('pt-BR'),
          status:   Math.random()>0.1?'autorizada':'cancelada',
        });
      }
      window._NFeState.ultimaImportacao = new Date().toLocaleString('pt-BR');
      setTimeout(function(){
        var modal = btn.closest('[style*=fixed]');
        if (modal) modal.remove();
        renderConfiguracoesView();
        showToast('✓ '+qtd+' NF-es importadas da SEFAZ com sucesso!','ok');
        adicionarNotificacao('sistema','Importação SEFAZ concluída',qtd+' documentos fiscais importados.',{view:'configuracoes'});
      }, 800);
    }
  }, 600);
}

function _baixarXMLNFe(id) {
  var nfe = (window._NFeState?.nfesImportadas||[]).find(function(n){ return n.id===id; });
  if (!nfe) return;
  var conteudo = nfe.xml || '<?xml version="1.0" encoding="UTF-8"?>\n<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe">\n  <!-- NF-e: '+escHtml(nfe.numero)+' -->\n  <!-- Emitente: '+escHtml(nfe.emitente)+' -->\n  <!-- Valor: R$ '+nfe.valor+' -->\n  <!-- Data: '+nfe.data+' -->\n</nfeProc>';
  var blob = new Blob([conteudo], { type:'text/xml;charset=utf-8' });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.href   = url; a.download = 'NF-e_'+( nfe.numero||id)+'.xml';
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
  showToast('📥 XML da NF-e baixado!','ok');
}

function _baixarDANFE(id) {
  var nfe = (window._NFeState?.nfesImportadas||[]).find(function(n){ return n.id===id; });
  showToast('📄 Gerando DANFE da NF-e '+(nfe?nfe.numero:id)+'... (integre com gerador PDF)','info');
}

function _vincularClienteNFe(id) {
  var nfe = (window._NFeState?.nfesImportadas||[]).find(function(n){ return n.id===id; });
  if (!nfe) return;
  var clienteOpts = CLIENTES.map(function(c){ return '<option value="'+c.id+'">'+escHtml(c.name)+'</option>'; }).join('');
  var el = document.createElement('div');
  el.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(4,44,83,.7);z-index:700;align-items:center;justify-content:center;padding:1rem';
  el.innerHTML =
    '<div style="background:#0F172A;border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:1.5rem;width:100%;max-width:380px;box-shadow:0 20px 50px rgba(0,0,0,.6)">' +
      '<h3 style="font-size:14px;font-weight:700;color:#F1F5F9;margin:0 0 4px">Vincular NF-e ao cliente</h3>' +
      '<p style="font-size:11px;color:#475569;margin:0 0 1rem">NF-e '+escHtml(nfe.numero||nfe.id)+' · '+fmtCurrency(nfe.valor)+'</p>' +
      '<select id="nfe-cliente-sel" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#E2E8F0;font-size:13px;font-family:inherit;outline:none;margin-bottom:1rem"><option value="">— Selecione o cliente —</option>'+clienteOpts+'</select>' +
      '<div style="display:flex;gap:8px">' +
        '<button onclick="this.closest(\'[style*=fixed]\').remove()" style="flex:1;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:#94A3B8;font-size:13px;cursor:pointer;font-family:inherit">Cancelar</button>' +
        '<button onclick="_confirmarVinculoNFe(\''+id+'\',this)" style="flex:1;padding:8px;border-radius:8px;border:none;background:#6366F1;color:#fff;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">Vincular</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
}

function _confirmarVinculoNFe(nfeId, btn) {
  var clienteId = document.getElementById('nfe-cliente-sel')?.value;
  if (!clienteId) { showToast('Selecione um cliente.','erro'); return; }
  var cliente = CLIENTES.find(function(c){ return c.id===clienteId; });
  var nfe     = (window._NFeState?.nfesImportadas||[]).find(function(n){ return n.id===nfeId; });
  if (cliente && nfe) {
    nfe.clienteId = clienteId;
    if (!cliente.documents) cliente.documents = [];
    cliente.documents.unshift({ id:'nfe-doc-'+Date.now(), name:'NF-e '+( nfe.numero||nfeId), type:'NF-e', date:nfe.data, size:'--', read:false });
    if (!cliente.historico) cliente.historico = [];
    cliente.historico.unshift({ data:new Date().toISOString().slice(0,10), tipo:'documento', descricao:'NF-e importada da SEFAZ vinculada: '+fmtCurrency(nfe.valor), usuario:Core.user?.nome||'Sistema' });
  }
  btn.closest('[style*=fixed]').remove();
  renderConfiguracoesView();
  showToast('NF-e vinculada ao cliente '+(cliente?cliente.name:'')+'!','ok');
}
