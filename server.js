const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/medicore_hospital';

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// =========================================================================
// 1. MODELO USUARIOS
// =========================================================================
const usuarioSchema = new mongoose.Schema(
    {
        nombre:        { type: String, required: [true, 'El nombre es obligatorio'], trim: true },
        email:         { type: String, required: [true, 'El correo es obligatorio'], trim: true, lowercase: true },
        telefono:      { type: String, required: [true, 'El teléfono es obligatorio'], trim: true },
        rol:           { type: String, enum: ['Paciente', 'Médico Especialista', 'Enfermería'], default: 'Paciente', required: true },
        especialidad:  { type: String, default: 'Atención General', trim: true },
        identificacion:{ type: String, required: [true, 'El expediente o cédula es obligatorio'], trim: true },
        ubicacion:     { type: String, required: [true, 'El consultorio es obligatorio'], trim: true },
        estado:        { type: String, enum: ['Activo', 'En Turno', 'En Consulta', 'Inactivo'], default: 'Activo' },
        notas:         { type: String, default: '', trim: true }
    },
    { timestamps: true, versionKey: false }
);
const Usuario = mongoose.model('Usuario', usuarioSchema, 'usuarios');

// =========================================================================
// 2. MODELO CONSEJOS
// =========================================================================
const consejoSchema = new mongoose.Schema(
    {
        categoria:     { type: String, required: true, index: true },
        titulo:        { type: String, required: true },
        contenido:     { type: String, required: true },
        palabrasClave: { type: [String], default: [] },
        urgencia:      { type: String, enum: ['alta', 'normal', 'baja'], default: 'normal' },
        emoji:         { type: String, default: '💡' },
        fuente:        { type: String, default: 'Consultorios Similares' }
    },
    { timestamps: true, versionKey: false }
);
const Consejo = mongoose.model('Consejo', consejoSchema, 'consejos');

// =========================================================================
// 3. MODELO CONSULTAS (NUEVO — registro de consultas IA)
// =========================================================================
const consultaSchema = new mongoose.Schema(
    {
        pacienteId:            { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
        pacienteNombre:        { type: String, required: true },
        pacienteIdentificacion:{ type: String, default: '' },
        pacienteTelefono:      { type: String, default: '' },
        pacienteEmail:         { type: String, default: '' },
        pacienteNotas:         { type: String, default: '' },
        tipo:                  { type: String, enum: ['consejos_iniciales', 'pregunta'], default: 'pregunta' },
        pregunta:              { type: String, required: true },
        respuesta:             { type: String, required: true },
        fuente:                { type: String, default: 'reglas' },
        consejos: [{
            titulo:    String,
            contenido: String,
            categoria: String,
            emoji:     String,
            urgencia:  String
        }],
        prioridad:      { type: String, enum: ['baja', 'normal', 'alta', 'urgente'], default: 'normal', index: true },
        revisada:       { type: Boolean, default: false, index: true },
        revisadaPor:    { type: String, default: '' },
        revisadaPorId:  { type: mongoose.Schema.Types.ObjectId, default: null },
        revisadaEn:     { type: Date, default: null },
        notasMedico:    { type: String, default: '' }
    },
    { timestamps: true, versionKey: false }
);
const Consulta = mongoose.model('Consulta', consultaSchema, 'consultas');

// =========================================================================
// 4. SEED DE CONSEJOS
// =========================================================================
const CONSEJOS_SEED = [
    { categoria: 'diabetes', titulo: 'Controla tu glucosa', emoji: '🩸', urgencia: 'alta', contenido: 'Mide tu glucosa en ayunas cada mañana y mantén un registro con fecha y hora. Evita ayunos prolongados y alimentos con azúcar añadida.', palabrasClave: ['diabetes','glucosa','azucar','insulina','hipoglucemia','hiperglucemia','diabetico'] },
    { categoria: 'diabetes', titulo: 'Cuida tus pies', emoji: '🦶', contenido: 'Revisa tus pies diariamente buscando heridas, ampollas o cambios de color. Usa calzado cerrado y cómodo.', palabrasClave: ['diabetes','pie','herida','ampolla','neuropatia'] },
    { categoria: 'diabetes', titulo: 'Alimentación para diabetes', emoji: '🥗', contenido: 'Prefiere vegetales, proteínas magras y granos integrales. Distribuye tus comidas en 4-5 tiempos al día. Evita refrescos y jugos industrializados.', palabrasClave: ['diabetes','dieta','alimentacion','comida','nutricion'] },
    { categoria: 'hipertension', titulo: 'Reduce el sodio', emoji: '🧂', urgencia: 'alta', contenido: 'Limita la sal a menos de 5 g al día. Evita embutidos, sopas instantáneas y enlatados. Condimenta con hierbas y limón.', palabrasClave: ['hipertension','presion','sal','sodio','tension'] },
    { categoria: 'hipertension', titulo: 'Camina 30 minutos diarios', emoji: '🚶', contenido: 'Realiza actividad aeróbica moderada al menos 30 min al día, 5 días por semana. Reduce la presión arterial hasta 8 mmHg.', palabrasClave: ['hipertension','presion','ejercicio','caminar'] },
    { categoria: 'hipertension', titulo: 'Toma tu medicamento a la misma hora', emoji: '💊', contenido: 'La adherencia al tratamiento antihipertensivo es clave. Usa alarmas y nunca suspendas sin consultar a tu médico.', palabrasClave: ['hipertension','medicamento','tratamiento','adherencia'] },
    { categoria: 'alergias', titulo: 'Identifica tu alérgeno', emoji: '⚠️', urgencia: 'alta', contenido: 'Anota fecha, hora y circunstancia de cada reacción alérgica. Si presentas dificultad para respirar o hinchazón de garganta, acude INMEDIATAMENTE a urgencias.', palabrasClave: ['alergia','alergias','alergeno','rinitis','urticaria','anafilaxia'] },
    { categoria: 'alergias', titulo: 'Porta tu identificación médica', emoji: '🆔', contenido: 'Lleva contigo una tarjeta o pulsera que indique tus alergias. Esto puede salvar tu vida en una emergencia.', palabrasClave: ['alergia','emergencia','identificacion'] },
    { categoria: 'embarazo', titulo: 'Ácido fólico y control prenatal', emoji: '🤰', urgencia: 'alta', contenido: 'Toma 400 mcg de ácido fólico diario. Acude a control prenatal cada mes. Evita alcohol, tabaco y medicamentos sin receta.', palabrasClave: ['embarazo','embarazada','prenatal','acido folico','gestacion'] },
    { categoria: 'embarazo', titulo: 'Signos de alarma en el embarazo', emoji: '🚨', urgencia: 'alta', contenido: 'Acude a urgencias si presentas: sangrado vaginal, dolor de cabeza intenso, visión borrosa, hinchazón de manos/cara o disminución de movimientos fetales.', palabrasClave: ['embarazo','sangrado','alarma','preeclampsia'] },
    { categoria: 'obesidad', titulo: 'Hidrátate con agua simple', emoji: '💧', contenido: 'Bebe entre 1.5 y 2 litros de agua al día. Evita bebidas azucaradas y jugos.', palabrasClave: ['obesidad','sobrepeso','peso','dieta','agua','hidratacion'] },
    { categoria: 'obesidad', titulo: 'Duerme 7-8 horas', emoji: '😴', contenido: 'El sueño insuficiente altera las hormonas del hambre. Establece un horario regular y evita pantallas 1 hora antes de dormir.', palabrasClave: ['obesidad','sueno','dormir','peso'] },
    { categoria: 'salud_mental', titulo: 'Practica respiración 4-7-8', emoji: '🧘', contenido: 'Inhala 4 segundos, retén 7, exhala 8. Repite 4 ciclos cuando sientas ansiedad.', palabrasClave: ['ansiedad','estres','depresion','mental','panico','nervios'] },
    { categoria: 'salud_mental', titulo: 'Habla con alguien de confianza', emoji: '💬', contenido: 'Compartir lo que sientes reduce la carga emocional. Si los síntomas persisten más de 2 semanas, busca apoyo profesional.', palabrasClave: ['ansiedad','depresion','mental','tristeza'] },
    { categoria: 'respiratorio', titulo: 'Evita el humo del tabaco', emoji: '🚭', contenido: 'No fumes y evita ambientes con humo. Si tienes asma o EPOC, mantén tu inhalador siempre a la mano.', palabrasClave: ['asma','epoc','tos','respiratorio','bronquitis','tabaco','fumar'] },
    { categoria: 'respiratorio', titulo: 'Signos de alarma respiratoria', emoji: '🫁', urgencia: 'alta', contenido: 'Acude a urgencias si presentas: dificultad para respirar en reposo, labios morados, fiebre alta persistente o tos con sangre.', palabrasClave: ['respiratorio','disnea','asma','tos','fiebre'] },
    { categoria: 'digestivo', titulo: 'Dieta blanda si hay gastritis', emoji: '🍲', contenido: 'Evita irritantes: café, alcohol, picante, frituras. Come en porciones pequeñas y frecuentes. No te acuestes hasta 2 horas después de comer.', palabrasClave: ['gastritis','colon','digestivo','estomago','acidez','reflujo'] },
    { categoria: 'general', titulo: 'Lávate las manos frecuentemente', emoji: '🧼', contenido: 'Usa agua y jabón durante al menos 20 segundos. Es la medida más eficaz para prevenir infecciones.', palabrasClave: ['general','higiene','infeccion','prevencion'] },
    { categoria: 'general', titulo: 'Vacúnate cada año', emoji: '💉', contenido: 'Aplica la vacuna contra la influenza cada temporada. Consulta tu cartilla para otras vacunas.', palabrasClave: ['general','vacuna','influenza','prevencion'] },
    { categoria: 'general', titulo: 'Chequeo anual', emoji: '🩺', contenido: 'Aunque te sientas bien, acude a revisión anual: presión arterial, glucosa, colesterol y peso.', palabrasClave: ['general','chequeo','prevencion','revision'] }
];

async function seedConsejos() {
    try {
        const count = await Consejo.countDocuments();
        if (count === 0) {
            await Consejo.insertMany(CONSEJOS_SEED);
            console.log(`✅ Seed: ${CONSEJOS_SEED.length} consejos insertados`);
        } else {
            console.log(`ℹ️  Consejos existentes: ${count}`);
        }
    } catch (e) { console.error('⚠️ Error al sembrar consejos:', e.message); }
}

// =========================================================================
// 5. CONEXIÓN + SEED
// =========================================================================
mongoose.connect(MONGO_URI)
    .then(async () => {
        console.log('=====================================================');
        console.log(' Conectado a MongoDB Community');
        console.log(' Base de datos lista');
        console.log('=====================================================');
        await Usuario.createCollection();
        await seedConsejos();
    })
    .catch((err) => {
        console.error('Error al conectar MongoDB:', err.message);
        console.error('Verifica que MongoDB Community esté encendido.');
    });

// =========================================================================
// 6. MOTOR IA
// =========================================================================
function normalizar(txt) {
    return String(txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function detectarPrioridad(pregunta, respuesta, consejos) {
    const texto = normalizar(`${pregunta || ''} ${respuesta || ''}`);
    const urgentes = ['dolor pecho','dolor en el pecho','sangrado','sangre','no respiro','dificultad respirar','desmayo','convulsion','suicidio','infarto','paro cardiaco','shock','emergencia','urgencia','me estoy muriendo','no puedo respirar'];
    if (urgentes.some(k => texto.includes(k))) return 'urgente';
    const altos = ['fiebre','vomito','diarrea','dolor fuerte','hinchazon','mareo','desmay','presion alta','azucar alta','hipoglucemia'];
    if (altos.some(k => texto.includes(k))) return 'alta';
    if (consejos && consejos.some(c => c.urgencia === 'alta')) return 'alta';
    return 'normal';
}

async function buscarConsejosRelevantes(texto, limite = 6) {
    const textoNorm = normalizar(texto);
    const consejos = await Consejo.find().lean();
    if (!consejos.length) return [];
    const scored = consejos.map(c => {
        let score = 0;
        const kwList = [...(c.palabrasClave || []), normalizar(c.categoria), normalizar(c.titulo)];
        kwList.forEach(kw => { if (kw && textoNorm.includes(normalizar(kw))) score += 10; });
        if (c.urgencia === 'alta') score += 3;
        return { ...c, _score: score };
    });
    const conMatch = scored.filter(c => c._score > 0).sort((a, b) => b._score - a._score);
    if (conMatch.length > 0) return conMatch.slice(0, limite);
    return scored.filter(c => c.categoria === 'general').sort((a, b) => b._score - a._score).slice(0, limite);
}

async function generarRespuestaIA(pregunta, paciente) {
    const contexto = [
        `Paciente: ${paciente?.nombre || 'Anónimo'}`,
        `Notas: ${paciente?.notas || 'sin notas'}`,
        `Especialidad: ${paciente?.especialidad || 'no especificado'}`,
        `Consultorio: ${paciente?.ubicacion || 'no especificado'}`
    ].join(' | ');

    if (process.env.OPENAI_API_KEY) {
        try {
            const tips = await buscarConsejosRelevantes(`${contexto} ${pregunta}`);
            const knowledge = tips.map(t => `- ${t.titulo}: ${t.contenido}`).join('\n');
            const r = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    temperature: 0.4,
                    max_tokens: 350,
                    messages: [
                        { role: 'system', content: 'Eres un asistente de salud de Farmacias Similares. Das consejos claros, breves, en español. NUNCA diagnosticas ni recetas medicamentos. Siempre recomiendas acudir al médico si hay signos de alarma. Usa la base de conocimiento proporcionada.' },
                        { role: 'user', content: `CONTEXTO PACIENTE: ${contexto}\n\nBASE DE CONOCIMIENTO:\n${knowledge}\n\nPREGUNTA: ${pregunta}` }
                    ]
                })
            });
            const data = await r.json();
            const txt = data.choices?.[0]?.message?.content;
            if (txt) return { respuesta: txt.trim(), fuente: 'openai', consejos: tips };
        } catch (e) { console.warn('OpenAI falló:', e.message); }
    }

    const tips = await buscarConsejosRelevantes(`${contexto} ${pregunta}`);
    let respuesta;
    if (tips.length === 0) {
        respuesta = `Hola ${paciente?.nombre || ''}. No encontré consejos específicos. Te recomiendo acudir al consultorio Similares más cercano.`;
    } else {
        const top = tips.slice(0, 3);
        const cuerpo = top.map((t, i) => `${i + 1}. ${t.emoji || '💡'} **${t.titulo}**\n${t.contenido}`).join('\n\n');
        respuesta = `Hola ${paciente?.nombre || ''}, revisé tu expediente y estas son mis recomendaciones:\n\n${cuerpo}\n\n⚠️ *Recuerda: estos consejos son informativos y no sustituyen la valoración médica presencial.*`;
    }
    return { respuesta, fuente: 'reglas', consejos: tips };
}

// =========================================================================
// 7. RUTAS USUARIOS
// =========================================================================
app.get('/api/health', (req, res) => {
    res.json({
        connected: mongoose.connection.readyState === 1,
        database: 'medicore_hospital',
        collections: ['usuarios', 'consejos', 'consultas']
    });
});

app.get('/api/usuarios', async (req, res) => {
    try { res.json(await Usuario.find().sort({ createdAt: -1 })); }
    catch (e) { res.status(500).json({ message: 'Error', error: e.message }); }
});

app.get('/api/usuarios/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'ID no válido' });
        const u = await Usuario.findById(req.params.id);
        if (!u) return res.status(404).json({ message: 'No encontrado' });
        res.json(u);
    } catch (e) { res.status(500).json({ message: 'Error', error: e.message }); }
});

app.post('/api/usuarios', async (req, res) => {
    try { res.status(201).json(await new Usuario(req.body).save()); }
    catch (e) { res.status(400).json({ message: 'Error al guardar', error: e.message }); }
});

app.put('/api/usuarios/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'ID no válido' });
        const u = await Usuario.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!u) return res.status(404).json({ message: 'No encontrado' });
        res.json(u);
    } catch (e) { res.status(400).json({ message: 'Error', error: e.message }); }
});

app.delete('/api/usuarios/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'ID no válido' });
        const u = await Usuario.findByIdAndDelete(req.params.id);
        if (!u) return res.status(404).json({ message: 'No encontrado' });
        res.json({ message: 'Eliminado', id: req.params.id });
    } catch (e) { res.status(500).json({ message: 'Error', error: e.message }); }
});

// =========================================================================
// 8. RUTAS IA + CONSULTAS
// =========================================================================
app.get('/api/ai/health', async (req, res) => {
    try {
        res.json({
            ok: true,
            consejosDisponibles: await Consejo.countDocuments(),
            consultasRegistradas: await Consulta.countDocuments(),
            openaiConfigurado: Boolean(process.env.OPENAI_API_KEY),
            motor: process.env.OPENAI_API_KEY ? 'OpenAI + MongoDB' : 'Reglas + MongoDB'
        });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

// Consejos personalizados + guarda consulta inicial si ?save=true
app.get('/api/ai/consejos/:pacienteId', async (req, res) => {
    try {
        const paciente = await Usuario.findById(req.params.pacienteId).lean();
        if (!paciente) return res.status(404).json({ error: 'Paciente no encontrado' });

        const texto = `${paciente.notas || ''} ${paciente.especialidad || ''}`;
        const tips = await buscarConsejosRelevantes(texto, 6);

        let consultaGuardada = null;
        if (req.query.save === 'true') {
            try {
                consultaGuardada = await Consulta.create({
                    pacienteId: paciente._id,
                    pacienteNombre: paciente.nombre || 'Paciente',
                    pacienteIdentificacion: paciente.identificacion || '',
                    pacienteTelefono: paciente.telefono || '',
                    pacienteEmail: paciente.email || '',
                    pacienteNotas: paciente.notas || '',
                    tipo: 'consejos_iniciales',
                    pregunta: '[Consulta inicial automática al abrir el asistente]',
                    respuesta: tips.map(t => `${t.emoji} ${t.titulo}: ${t.contenido}`).join('\n\n'),
                    fuente: process.env.OPENAI_API_KEY ? 'openai' : 'reglas',
                    consejos: (tips || []).map(c => ({
                        titulo: c.titulo, contenido: c.contenido, categoria: c.categoria,
                        emoji: c.emoji, urgencia: c.urgencia
                    })),
                    prioridad: 'normal'
                });
            } catch (e) { console.warn('No se pudo guardar la consulta inicial:', e.message); }
        }

        res.json({
            paciente: { _id: paciente._id, nombre: paciente.nombre },
            saludo: `Hola ${paciente.nombre?.split(' ')[0] || ''} 👋, estos son consejos de salud personalizados para ti:`,
            consejos: tips,
            consultaId: consultaGuardada?._id || null,
            generadoPor: process.env.OPENAI_API_KEY ? 'IA híbrida (OpenAI + MongoDB)' : 'Motor de reglas (MongoDB)',
            disclaimer: 'Esta información es orientativa. No sustituye una consulta médica presencial.'
        });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Chat libre — guarda cada consulta en MongoDB
app.post('/api/ai/preguntar', async (req, res) => {
    try {
        const { pregunta, pacienteId, paciente: pacientePayload } = req.body;
        if (!pregunta || pregunta.trim().length < 3) return res.status(400).json({ error: 'Pregunta muy corta' });

        let paciente = pacientePayload;
        if (pacienteId && mongoose.Types.ObjectId.isValid(pacienteId)) {
            paciente = await Usuario.findById(pacienteId).lean();
        }

        const { respuesta, fuente, consejos } = await generarRespuestaIA(pregunta, paciente || {});

        let consultaGuardada = null;
        if (paciente && paciente._id && mongoose.Types.ObjectId.isValid(paciente._id)) {
            try {
                consultaGuardada = await Consulta.create({
                    pacienteId: paciente._id,
                    pacienteNombre: paciente.nombre || 'Paciente',
                    pacienteIdentificacion: paciente.identificacion || '',
                    pacienteTelefono: paciente.telefono || '',
                    pacienteEmail: paciente.email || '',
                    pacienteNotas: paciente.notas || '',
                    tipo: 'pregunta',
                    pregunta,
                    respuesta,
                    fuente,
                    consejos: (consejos || []).slice(0, 6).map(c => ({
                        titulo: c.titulo, contenido: c.contenido, categoria: c.categoria,
                        emoji: c.emoji, urgencia: c.urgencia
                    })),
                    prioridad: detectarPrioridad(pregunta, respuesta, consejos)
                });
            } catch (e) { console.warn('No se pudo guardar consulta:', e.message); }
        }

        res.json({
            respuesta, fuente, consejos,
            consultaId: consultaGuardada?._id || null,
            timestamp: new Date().toISOString()
        });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Listar todas las consultas (para médicos)
app.get('/api/consultas', async (req, res) => {
    try {
        const { pacienteId, revisada, prioridad, tipo, q, limit = 200 } = req.query;
        const filter = {};
        if (pacienteId && mongoose.Types.ObjectId.isValid(pacienteId)) filter.pacienteId = pacienteId;
        if (revisada !== undefined && revisada !== '' && revisada !== 'ALL') filter.revisada = revisada === 'true';
        if (prioridad && prioridad !== 'ALL') filter.prioridad = prioridad;
        if (tipo && tipo !== 'ALL') filter.tipo = tipo;
        if (q) {
            const safe = String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.$or = [
                { pacienteNombre: new RegExp(safe, 'i') },
                { pregunta: new RegExp(safe, 'i') },
                { respuesta: new RegExp(safe, 'i') },
                { pacienteIdentificacion: new RegExp(safe, 'i') }
            ];
        }
        const list = await Consulta.find(filter).sort({ createdAt: -1 }).limit(parseInt(limit));
        res.json(list);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Estadísticas
app.get('/api/consultas/stats', async (req, res) => {
    try {
        const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
        const [total, noRevisadas, hoyCount, urgentes, pacientesUnicos] = await Promise.all([
            Consulta.countDocuments(),
            Consulta.countDocuments({ revisada: false }),
            Consulta.countDocuments({ createdAt: { $gte: hoy } }),
            Consulta.countDocuments({ prioridad: 'urgente', revisada: false }),
            Consulta.distinct('pacienteId')
        ]);
        res.json({ total, noRevisadas, hoy: hoyCount, urgentes, pacientesUnicos: pacientesUnicos.length });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Consultas por paciente
app.get('/api/consultas/paciente/:pacienteId', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.pacienteId)) return res.status(400).json({ error: 'ID no válido' });
        const list = await Consulta.find({ pacienteId: req.params.pacienteId }).sort({ createdAt: -1 });
        res.json(list);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Marcar consulta como revisada + nota médica
app.put('/api/consultas/:id/revisar', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'ID no válido' });
        const { revisadaPor, revisadaPorId, notasMedico } = req.body;
        const update = {
            revisada: true,
            revisadaPor: revisadaPor || 'Médico',
            revisadaPorId: revisadaPorId && mongoose.Types.ObjectId.isValid(revisadaPorId) ? revisadaPorId : null,
            revisadaEn: new Date(),
            notasMedico: notasMedico || ''
        };
        const c = await Consulta.findByIdAndUpdate(req.params.id, update, { new: true });
        if (!c) return res.status(404).json({ error: 'No encontrada' });
        res.json(c);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Eliminar consulta
app.delete('/api/consultas/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'ID no válido' });
        const c = await Consulta.findByIdAndDelete(req.params.id);
        if (!c) return res.status(404).json({ error: 'No encontrada' });
        res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// =========================================================================
// 9. ARRANQUE
// =========================================================================
app.listen(PORT, () => console.log(`Servidor: http://localhost:${PORT}`));
