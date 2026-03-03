import { useState, useEffect, useCallback, useMemo } from 'react';
import { vehiclesService, logActivity } from '../lib/firebaseServices';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from '../components/ui/card';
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
  Wrench, 
  Zap,
  Hammer,
  Wind,
  CircleDot,
  Droplet,
  Paintbrush,
  Brush,
  CheckCircle2,
  Snowflake,
  AlertCircle,
  Plus,
  Search
} from 'lucide-react';
import { toast } from 'sonner';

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

const sectors = Object.keys(sectorLabels);

export const Manutencao = () => {
  const { user, isProgramador } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [allVehicles, setAllVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSector, setSelectedSector] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState('release');
  const [sendToMaintenanceData, setSendToMaintenanceData] = useState({ 
    vehicleId: '', 
    setor: '', 
    observacoes: '',
    searchTerm: ''
  });
  const [updating, setUpdating] = useState(false);

  const fetchVehicles = useCallback(async () => {
    try {
      const allData = await vehiclesService.list();
      const maintenanceVehicles = allData.filter(v => v.status === 'manutencao');
      
      if (selectedSector !== 'all') {
        setVehicles(maintenanceVehicles.filter(v => v.setor_atual === selectedSector));
      } else {
        setVehicles(maintenanceVehicles);
      }
      
      setAllVehicles(allData.filter(v => v.status === 'disponivel'));
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedSector]);

  useEffect(() => {
    fetchVehicles();
    const interval = setInterval(fetchVehicles, 5000);
    return () => clearInterval(interval);
  }, [fetchVehicles]);

  const filteredAvailableVehicles = useMemo(() => {
    const searchTerm = sendToMaintenanceData.searchTerm.toLowerCase().trim();
    if (!searchTerm) return allVehicles;
    
    return allVehicles.filter(v => 
      v.numero.toLowerCase().includes(searchTerm) ||
      v.placa.toLowerCase().includes(searchTerm)
    );
  }, [allVehicles, sendToMaintenanceData.searchTerm]);

  const handleRelease = async () => {
    if (!selectedVehicle) return;
    
    setUpdating(true);
    try {
      const oldStatus = selectedVehicle.status;
      await vehiclesService.updateStatus(selectedVehicle.id, {
        status: 'disponivel',
        setor_atual: null,
        horario_programado: null
      });
      
      await logActivity(
        selectedVehicle,
        'STATUS',
        `Status: ${oldStatus} → disponivel`,
        user
      );
      
      toast.success(`Veículo ${selectedVehicle.numero} liberado para operação!`);
      setDialogOpen(false);
      setSelectedVehicle(null);
      fetchVehicles();
    } catch (error) {
      toast.error('Erro ao liberar veículo');
    } finally {
      setUpdating(false);
    }
  };

  const handleSendToMaintenance = async () => {
    if (!sendToMaintenanceData.vehicleId || !sendToMaintenanceData.setor) {
      toast.error('Selecione o veículo e o setor');
      return;
    }
    
    setUpdating(true);
    try {
      const vehicle = allVehicles.find(v => v.id === sendToMaintenanceData.vehicleId);
      
      await vehiclesService.updateStatus(sendToMaintenanceData.vehicleId, {
        status: 'manutencao',
        setor_atual: sendToMaintenanceData.setor,
        horario_programado: null
      });
      
      let details = `Status: disponivel → manutencao | Setor: ${sendToMaintenanceData.setor}`;
      if (sendToMaintenanceData.observacoes) {
        details += ` | Obs: ${sendToMaintenanceData.observacoes}`;
      }
      
      await logActivity(vehicle, 'STATUS', details, user);
      
      toast.success(`Veículo ${vehicle?.numero} enviado para ${sectorLabels[sendToMaintenanceData.setor]}!`);
      setDialogOpen(false);
      setSendToMaintenanceData({ vehicleId: '', setor: '', observacoes: '', searchTerm: '' });
      fetchVehicles();
    } catch (error) {
      toast.error('Erro ao enviar veículo para manutenção');
    } finally {
      setUpdating(false);
    }
  };

  const openSendToMaintenanceDialog = () => {
    setSendToMaintenanceData({ vehicleId: '', setor: '', observacoes: '', searchTerm: '' });
    setDialogType('send');
    setDialogOpen(true);
  };

  const openReleaseDialog = (vehicle) => {
    setSelectedVehicle(vehicle);
    setDialogType('release');
    setDialogOpen(true);
  };

  const groupedBySector = vehicles.reduce((acc, vehicle) => {
    const sector = vehicle.setor_atual || 'sem_setor';
    if (!acc[sector]) acc[sector] = [];
    acc[sector].push(vehicle);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="manutencao-page">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Select value={selectedSector} onValueChange={setSelectedSector}>
            <SelectTrigger className="w-48" data-testid="sector-filter">
              <SelectValue placeholder="Filtrar por setor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os setores</SelectItem>
              {sectors.map(sector => (
                <SelectItem key={sector} value={sector}>
                  {sectorLabels[sector]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Badge variant="secondary" className="bg-amber-100 text-amber-800">
            <Wrench className="w-3 h-3 mr-1" />
            {vehicles.length} em manutenção
          </Badge>
        </div>
        <Button 
          onClick={openSendToMaintenanceDialog} 
          className="bg-amber-600 hover:bg-amber-700"
          data-testid="send-to-maintenance-btn"
        >
          <Plus className="w-4 h-4 mr-2" />
          Enviar para Manutenção
        </Button>
      </div>

      {vehicles.length === 0 ? (
        <Card className="bg-white border-slate-200">
          <CardContent className="p-12 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
            <h3 className="font-heading text-xl font-semibold text-slate-900 mb-2">
              Nenhum veículo em manutenção
            </h3>
            <p className="text-slate-500">
              {selectedSector !== 'all' 
                ? `Não há veículos no setor de ${sectorLabels[selectedSector]}`
                : 'Todos os veículos estão disponíveis para operação'
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {selectedSector === 'all' ? (
            Object.entries(groupedBySector).map(([sector, sectorVehicles]) => {
              const Icon = sectorIcons[sector] || Wrench;
              return (
                <div key={sector} data-testid={`sector-group-${sector}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <Icon className="w-5 h-5 text-slate-600" />
                    <h2 className="font-heading text-lg font-semibold text-slate-900">
                      {sectorLabels[sector] || 'Sem Setor'}
                    </h2>
                    <Badge variant="outline" className="ml-2">
                      {sectorVehicles.length}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {sectorVehicles.map(vehicle => (
                      <VehicleCard 
                        key={vehicle.id} 
                        vehicle={vehicle}
                        canRelease={isProgramador}
                        onRelease={() => openReleaseDialog(vehicle)}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {vehicles.map(vehicle => (
                <VehicleCard 
                  key={vehicle.id} 
                  vehicle={vehicle}
                  canRelease={isProgramador}
                  onRelease={() => openReleaseDialog(vehicle)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">
              {dialogType === 'release' ? 'Liberar Veículo' : 'Enviar para Manutenção'}
            </DialogTitle>
            <DialogDescription>
              {dialogType === 'release' 
                ? 'Confirmar liberação do veículo para operação?'
                : 'Selecione o veículo e o setor de manutenção'
              }
            </DialogDescription>
          </DialogHeader>
          
          {dialogType === 'release' && selectedVehicle && (
            <div className="py-4">
              <div className="p-4 bg-slate-50 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Número</span>
                  <span className="font-heading text-xl font-bold">{selectedVehicle.numero}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Placa</span>
                  <span className="font-mono text-sm">{selectedVehicle.placa}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Setor atual</span>
                  <span className="text-sm">{sectorLabels[selectedVehicle.setor_atual] || '-'}</span>
                </div>
              </div>
            </div>
          )}

          {dialogType === 'send' && (
            <div className="py-4 space-y-4">
              <div className="space-y-2">
                <Label>Buscar Veículo</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Digite o número ou placa..."
                    value={sendToMaintenanceData.searchTerm}
                    onChange={(e) => setSendToMaintenanceData({
                      ...sendToMaintenanceData, 
                      searchTerm: e.target.value,
                      vehicleId: ''
                    })}
                    className="pl-9"
                    data-testid="search-vehicle-input"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Veículo Disponível</Label>
                <Select 
                  value={sendToMaintenanceData.vehicleId} 
                  onValueChange={(v) => setSendToMaintenanceData({...sendToMaintenanceData, vehicleId: v})}
                >
                  <SelectTrigger data-testid="select-vehicle-maintenance">
                    <SelectValue placeholder="Selecione o veículo" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredAvailableVehicles.length === 0 ? (
                      <SelectItem value="none" disabled>
                        {sendToMaintenanceData.searchTerm 
                          ? 'Nenhum veículo encontrado' 
                          : 'Nenhum veículo disponível'
                        }
                      </SelectItem>
                    ) : (
                      filteredAvailableVehicles.map(v => (
                        <SelectItem key={v.id} value={v.id}>
                          <span className="font-bold">{v.numero}</span> - {v.placa} ({v.tipo})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label>Setor de Manutenção</Label>
                <Select 
                  value={sendToMaintenanceData.setor} 
                  onValueChange={(v) => setSendToMaintenanceData({...sendToMaintenanceData, setor: v})}
                >
                  <SelectTrigger data-testid="select-sector-maintenance">
                    <SelectValue placeholder="Selecione o setor" />
                  </SelectTrigger>
                  <SelectContent>
                    {sectors.map(sector => {
                      const Icon = sectorIcons[sector];
                      return (
                        <SelectItem key={sector} value={sector}>
                          <div className="flex items-center gap-2">
                            <Icon className="w-4 h-4" />
                            {sectorLabels[sector]}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Observações</Label>
                <Textarea
                  placeholder="Descreva o problema ou motivo da manutenção..."
                  value={sendToMaintenanceData.observacoes}
                  onChange={(e) => setSendToMaintenanceData({...sendToMaintenanceData, observacoes: e.target.value})}
                  className="min-h-[80px] resize-none"
                  data-testid="observacoes-input"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            {dialogType === 'release' ? (
              <Button 
                onClick={handleRelease} 
                disabled={updating}
                className="bg-emerald-600 hover:bg-emerald-700"
                data-testid="confirm-release-btn"
              >
                {updating ? 'Liberando...' : 'Confirmar Liberação'}
              </Button>
            ) : (
              <Button 
                onClick={handleSendToMaintenance} 
                disabled={updating || !sendToMaintenanceData.vehicleId || !sendToMaintenanceData.setor}
                className="bg-amber-600 hover:bg-amber-700"
                data-testid="confirm-send-maintenance-btn"
              >
                {updating ? 'Enviando...' : 'Enviar para Manutenção'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const VehicleCard = ({ vehicle, canRelease, onRelease }) => {
  const Icon = sectorIcons[vehicle.setor_atual] || Wrench;
  
  return (
    <Card 
      className="vehicle-card-manutencao bg-white border-slate-200 shadow-sm card-hover"
      data-testid={`vehicle-card-${vehicle.id}`}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="font-heading text-2xl font-bold text-slate-900 tracking-tight">
              {vehicle.numero}
            </h3>
            <p className="font-mono text-sm text-slate-500">{vehicle.placa}</p>
          </div>
          <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
            <Icon className="w-5 h-5 text-amber-600" />
          </div>
        </div>
        
        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-500">Tipo:</span>
            <span className="text-slate-700">{vehicle.tipo}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-500">Carroceria:</span>
            <span className="text-slate-700">{vehicle.carroceria}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            {vehicle.ar_condicionado ? (
              <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                <Snowflake className="w-3 h-3 mr-1" />
                Com A/C
              </Badge>
            ) : (
              <Badge variant="secondary" className="bg-slate-100 text-slate-600">
                Sem A/C
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <Badge className="bg-amber-100 text-amber-700 border-0">
            <AlertCircle className="w-3 h-3 mr-1" />
            {sectorLabels[vehicle.setor_atual] || 'Em manutenção'}
          </Badge>
          {canRelease && (
            <Button 
              size="sm" 
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={onRelease}
              data-testid={`release-btn-${vehicle.id}`}
            >
              Liberar
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
