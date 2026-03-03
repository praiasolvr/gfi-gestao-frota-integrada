import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from './firebase';

// ============== VEHICLES ==============

export const vehiclesService = {
  // Listar veículos com filtros opcionais
  async list(filters = {}) {
    let q = collection(db, 'vehicles');
    const constraints = [];
    
    if (filters.status) {
      constraints.push(where('status', '==', filters.status));
    }
    if (filters.setor) {
      constraints.push(where('setor_atual', '==', filters.setor));
    }
    
    if (constraints.length > 0) {
      q = query(q, ...constraints);
    }
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Buscar veículo por ID
  async get(id) {
    const docRef = doc(db, 'vehicles', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    throw new Error('Veículo não encontrado');
  },

  // Criar veículo
  async create(data) {
    const vehicleData = {
      ...data,
      status: 'disponivel',
      setor_atual: null,
      horario_programado: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    
    const docRef = await addDoc(collection(db, 'vehicles'), vehicleData);
    return { id: docRef.id, ...vehicleData };
  },

  // Atualizar veículo
  async update(id, data) {
    const docRef = doc(db, 'vehicles', id);
    const updateData = {
      ...data,
      updatedAt: serverTimestamp()
    };
    await updateDoc(docRef, updateData);
    return this.get(id);
  },

  // Atualizar status do veículo
  async updateStatus(id, statusData) {
    const docRef = doc(db, 'vehicles', id);
    const updateData = {
      status: statusData.status,
      setor_atual: statusData.setor_atual || null,
      horario_programado: statusData.horario_programado || null,
      motorista: statusData.motorista !== undefined ? statusData.motorista : null,
      hora_inicio_jornada: statusData.hora_inicio_jornada || null,
      hora_inicio_intervalo: statusData.hora_inicio_intervalo || null,
      hora_final_intervalo: statusData.hora_final_intervalo || null,
      hora_final_jornada: statusData.hora_final_jornada || null,
      terminal: statusData.terminal || null,
      updatedAt: serverTimestamp()
    };
    await updateDoc(docRef, updateData);
    return this.get(id);
  },

  // Excluir veículo
  async delete(id) {
    const docRef = doc(db, 'vehicles', id);
    await deleteDoc(docRef);
    return { success: true };
  }
};

// ============== USERS ==============

export const usersService = {
  // Listar usuários
  async list() {
    const snapshot = await getDocs(collection(db, 'users'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Buscar usuário por ID
  async get(id) {
    const docRef = doc(db, 'users', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    throw new Error('Usuário não encontrado');
  },

  // Atualizar role do usuário
  async updateRole(id, role) {
    const docRef = doc(db, 'users', id);
    await updateDoc(docRef, { role });
    return this.get(id);
  },

  // Excluir usuário (apenas do Firestore, não do Auth)
  async delete(id) {
    const docRef = doc(db, 'users', id);
    await deleteDoc(docRef);
    return { success: true };
  }
};

// ============== ACTIVITY LOGS ==============

export const logsService = {
  // Listar logs com filtros
  async list(filters = {}) {
    let q = query(
      collection(db, 'activity_logs'),
      orderBy('timestamp', 'desc'),
      limit(filters.limit || 100)
    );
    
    if (filters.vehicle_id) {
      q = query(
        collection(db, 'activity_logs'),
        where('vehicle_id', '==', filters.vehicle_id),
        orderBy('timestamp', 'desc'),
        limit(filters.limit || 100)
      );
    }
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        timestamp: data.timestamp?.toDate?.()?.toISOString() || data.timestamp
      };
    });
  },

  // Criar log de atividade
  async create(logData) {
    const data = {
      ...logData,
      timestamp: serverTimestamp()
    };
    const docRef = await addDoc(collection(db, 'activity_logs'), data);
    return { id: docRef.id, ...data };
  }
};

// ============== STATS ==============

export const statsService = {
  async get() {
    const vehicles = await vehiclesService.list();
    
    const stats = {
      total_vehicles: vehicles.length,
      disponivel: vehicles.filter(v => v.status === 'disponivel').length,
      manutencao: vehicles.filter(v => v.status === 'manutencao').length,
      programado: vehicles.filter(v => v.status === 'programado').length,
      bloqueado: vehicles.filter(v => v.status === 'bloqueado').length,
      por_setor: {}
    };

    const setores = ['eletrica', 'reformadora', 'ar_condicionado', 'pneus', 'lubrificacao', 'funilaria', 'pintura'];
    setores.forEach(setor => {
      stats.por_setor[setor] = vehicles.filter(
        v => v.setor_atual === setor && v.status === 'manutencao'
      ).length;
    });

    return stats;
  }
};

// ============== SEED DATA ==============

export const seedService = {
  async seed() {
    // Verificar se já existem veículos
    const existingVehicles = await vehiclesService.list();
    if (existingVehicles.length > 0) {
      return { message: 'Dados já existem' };
    }

    // Criar veículos de exemplo
    const sampleVehicles = [
      { numero: '001', placa: 'ABC-1234', tipo: 'Ônibus Urbano', ar_condicionado: true, carroceria: 'Marcopolo Torino' },
      { numero: '002', placa: 'DEF-5678', tipo: 'Ônibus Urbano', ar_condicionado: false, carroceria: 'Caio Apache' },
      { numero: '003', placa: 'GHI-9012', tipo: 'Micro-ônibus', ar_condicionado: true, carroceria: 'Volare' },
      { numero: '004', placa: 'JKL-3456', tipo: 'Ônibus Rodoviário', ar_condicionado: true, carroceria: 'Busscar' },
      { numero: '005', placa: 'MNO-7890', tipo: 'Ônibus Urbano', ar_condicionado: false, carroceria: 'Marcopolo Torino' },
    ];

    const statuses = ['disponivel', 'manutencao', 'programado', 'manutencao', 'disponivel'];
    const setores = [null, 'eletrica', null, 'pneus', null];
    const horarios = [null, null, '06:30', null, null];

    for (let i = 0; i < sampleVehicles.length; i++) {
      const vehicleData = {
        ...sampleVehicles[i],
        status: statuses[i],
        setor_atual: setores[i],
        horario_programado: horarios[i],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await addDoc(collection(db, 'vehicles'), vehicleData);
    }

    return { message: 'Dados de exemplo criados com sucesso' };
  }
};

// Helper para criar log de atividade
export const logActivity = async (vehicle, action, details, user) => {
  await logsService.create({
    vehicle_id: vehicle.id,
    vehicle_numero: vehicle.numero,
    vehicle_placa: vehicle.placa,
    action,
    details,
    user_id: user.id,
    user_name: user.name
  });
};
