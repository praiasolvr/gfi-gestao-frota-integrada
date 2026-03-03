import { useState, useEffect, useCallback } from 'react';
import { statsService, logsService } from '../lib/firebaseServices';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { 
  Bus, 
  CheckCircle2, 
  Wrench, 
  CalendarClock, 
  AlertCircle,
  Zap,
  Paintbrush,
  Wind,
  CircleDot,
  Droplet,
  Hammer,
  Brush,
  Clock
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const sectorIcons = {
  eletrica: Zap,
  reformadora: Hammer,
  ar_condicionado: Wind,
  pneus: CircleDot,
  lubrificacao: Droplet,
  funilaria: Paintbrush,
  pintura: Brush
};

const sectorLabels = {
  eletrica: 'Elétrica',
  reformadora: 'Reformadora',
  ar_condicionado: 'Ar Condicionado',
  pneus: 'Pneus',
  lubrificacao: 'Lubrificação',
  funilaria: 'Funilaria',
  pintura: 'Pintura'
};

export const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [statsData, logsData] = await Promise.all([
        statsService.get(),
        logsService.list({ limit: 10 })
      ]);
      setStats(statsData);
      setRecentLogs(logsData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="dashboard">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="bg-white border-slate-200 shadow-sm" data-testid="stat-total">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Frota</p>
                <p className="stat-number text-slate-900">{stats?.total_vehicles || 0}</p>
              </div>
              <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                <Bus className="w-6 h-6 text-slate-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm" data-testid="stat-disponivel">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Disponíveis</p>
                <p className="stat-number text-emerald-600">{stats?.disponivel || 0}</p>
              </div>
              <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm" data-testid="stat-manutencao">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Em Manutenção</p>
                <p className="stat-number text-amber-600">{stats?.manutencao || 0}</p>
              </div>
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                <Wrench className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm" data-testid="stat-programado">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Programados</p>
                <p className="stat-number text-blue-600">{stats?.programado || 0}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <CalendarClock className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm" data-testid="stat-bloqueado">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Bloqueados</p>
                <p className="stat-number text-red-600">{stats?.bloqueado || 0}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sectors breakdown */}
        <Card className="lg:col-span-5 bg-white border-slate-200 shadow-sm" data-testid="sector-breakdown">
          <CardHeader className="pb-4">
            <CardTitle className="font-heading text-lg font-semibold tracking-tight">
              Veículos por Setor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(stats?.por_setor || {}).map(([setor, count]) => {
                const Icon = sectorIcons[setor] || Wrench;
                return (
                  <div 
                    key={setor} 
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                    data-testid={`sector-${setor}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center border border-slate-200">
                        <Icon className="w-4 h-4 text-slate-600" />
                      </div>
                      <span className="text-sm font-medium text-slate-700">
                        {sectorLabels[setor] || setor}
                      </span>
                    </div>
                    <span className={`font-heading text-xl font-bold ${count > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="lg:col-span-7 bg-white border-slate-200 shadow-sm" data-testid="recent-activity">
          <CardHeader className="pb-4">
            <CardTitle className="font-heading text-lg font-semibold tracking-tight">
              Atividade Recente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {recentLogs.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  Nenhuma atividade registrada
                </p>
              ) : (
                recentLogs.map((log) => (
                  <div 
                    key={log.id} 
                    className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg"
                    data-testid={`log-${log.id}`}
                  >
                    <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center border border-slate-200 flex-shrink-0">
                      <span className="text-xs font-medium text-slate-600">
                        {log.user_name?.charAt(0).toUpperCase() || '?'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-sm font-medium text-slate-900">
                          {log.vehicle_numero}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="font-mono text-xs text-slate-500">
                          {log.vehicle_placa}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 truncate">
                        {log.details}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-slate-500">
                          por {log.user_name}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {log.timestamp ? formatDistanceToNow(new Date(log.timestamp), { addSuffix: true, locale: ptBR }) : 'agora'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
