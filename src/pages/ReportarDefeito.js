import { useState, useEffect, useCallback, useMemo } from 'react';
import { vehiclesService, logsService, logActivity } from '../lib/firebaseServices';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { 
  AlertTriangle, 
  Search,
  Send,
  Clock,
  CheckCircle2,
  Bus
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const ReportarDefeito = () => {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    vehicleId: '',
    searchTerm: '',
    descricao: '',
    urgencia: 'normal'
  });

  const fetchData = useCallback(async () => {
    try {
      const [vehiclesData, logsData] = await Promise.all([
        vehiclesService.list(),
        logsService.list({ limit: 50 })
      ]);
      
      // Filtrar veículos disponíveis ou em operação
      setVehicles(vehiclesData.filter(v => v.status === 'disponivel' || v.status === 'programado'));
      
      // Filtrar logs de defeitos reportados
      const defectReports = logsData.filter(log => log.action === 'DEFEITO');
      setReports(defectReports);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const filteredVehicles = useMemo(() => {
    const searchTerm = formData.searchTerm.toLowerCase().trim();
    if (!searchTerm) return vehicles;
    
    return vehicles.filter(v => 
      v.numero.toLowerCase().includes(searchTerm) ||
      v.placa.toLowerCase().includes(searchTerm)
    );
  }, [vehicles, formData.searchTerm]);

  const handleSubmit = async () => {
    if (!formData.vehicleId || !formData.descricao) {
      toast.error('Preencha o veículo e a descrição do defeito');
      return;
    }
    
    setSubmitting(true);
    try {
      const vehicle = vehicles.find(v => v.id === formData.vehicleId);
      
      const details = `[${formData.urgencia.toUpperCase()}] ${formData.descricao}`;
      
      await logActivity(vehicle, 'DEFEITO', details, user);
      
      toast.success('Defeito reportado com sucesso! O programador será notificado.');
      setDialogOpen(false);
      setFormData({ vehicleId: '', searchTerm: '', descricao: '', urgencia: 'normal' });
      fetchData();
    } catch (error) {
      toast.error('Erro ao reportar defeito');
    } finally {
      setSubmitting(false);
    }
  };

  const getUrgencyBadge = (details) => {
    if (details?.includes('[URGENTE]')) {
      return <Badge className="bg-red-100 text-red-800">Urgente</Badge>;
    } else if (details?.includes('[ALTA]')) {
      return <Badge className="bg-orange-100 text-orange-800">Alta</Badge>;
    }
    return <Badge className="bg-blue-100 text-blue-800">Normal</Badge>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="reportar-defeito-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-xl font-semibold text-slate-900">
            Reportar Defeito
          </h2>
          <p className="text-sm text-slate-500">
            Informe defeitos encontrados nos veículos para o programador
          </p>
        </div>
        <Button 
          onClick={() => setDialogOpen(true)} 
          className="bg-orange-600 hover:bg-orange-700"
          data-testid="new-report-btn"
        >
          <AlertTriangle className="w-4 h-4 mr-2" />
          Reportar Defeito
        </Button>
      </div>

      {/* Recent Reports */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="font-heading text-lg font-semibold tracking-tight flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-500" />
            Defeitos Reportados Recentemente
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
              <p className="text-slate-500">Nenhum defeito reportado recentemente</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <div 
                  key={report.id}
                  className="flex items-start gap-4 p-4 bg-slate-50 rounded-lg"
                  data-testid={`report-${report.id}`}
                >
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Bus className="w-5 h-5 text-orange-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-heading text-lg font-bold text-slate-900">
                        {report.vehicle_numero}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {report.vehicle_placa}
                      </span>
                      {getUrgencyBadge(report.details)}
                    </div>
                    <p className="text-sm text-slate-600 mb-2">
                      {report.details?.replace(/\[(URGENTE|ALTA|NORMAL)\]\s*/i, '')}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Clock className="w-3 h-3" />
                      <span>
                        {report.timestamp 
                          ? formatDistanceToNow(new Date(report.timestamp), { addSuffix: true, locale: ptBR })
                          : 'agora'
                        }
                      </span>
                      <span>•</span>
                      <span>por {report.user_name}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              Reportar Defeito
            </DialogTitle>
            <DialogDescription>
              Descreva o defeito encontrado no veículo
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <Label>Buscar Veículo</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Digite o número ou placa..."
                  value={formData.searchTerm}
                  onChange={(e) => setFormData({
                    ...formData, 
                    searchTerm: e.target.value,
                    vehicleId: ''
                  })}
                  className="pl-9"
                  data-testid="search-vehicle-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Veículo</Label>
              <Select 
                value={formData.vehicleId} 
                onValueChange={(v) => setFormData({...formData, vehicleId: v})}
              >
                <SelectTrigger data-testid="select-vehicle">
                  <SelectValue placeholder="Selecione o veículo" />
                </SelectTrigger>
                <SelectContent>
                  {filteredVehicles.length === 0 ? (
                    <SelectItem value="none" disabled>
                      Nenhum veículo encontrado
                    </SelectItem>
                  ) : (
                    filteredVehicles.map(v => (
                      <SelectItem key={v.id} value={v.id}>
                        <span className="font-bold">{v.numero}</span> - {v.placa}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Urgência</Label>
              <Select 
                value={formData.urgencia} 
                onValueChange={(v) => setFormData({...formData, urgencia: v})}
              >
                <SelectTrigger data-testid="select-urgencia">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="alta">Alta</SelectItem>
                  <SelectItem value="urgente">Urgente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Descrição do Defeito</Label>
              <Textarea
                placeholder="Descreva detalhadamente o defeito encontrado..."
                value={formData.descricao}
                onChange={(e) => setFormData({...formData, descricao: e.target.value})}
                className="min-h-[100px] resize-none"
                data-testid="descricao-input"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={submitting || !formData.vehicleId || !formData.descricao}
              className="bg-orange-600 hover:bg-orange-700"
              data-testid="submit-report-btn"
            >
              <Send className="w-4 h-4 mr-2" />
              {submitting ? 'Enviando...' : 'Enviar Relatório'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
