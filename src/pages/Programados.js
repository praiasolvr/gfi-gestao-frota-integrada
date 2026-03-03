import { useState, useEffect, useCallback, useRef } from 'react';
import { vehiclesService, logActivity } from '../lib/firebaseServices';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  CalendarClock, 
  Clock,
  CheckCircle2,
  Snowflake,
  Play,
  Upload,
  FileSpreadsheet,
  User,
  MapPin,
  Plus
} from 'lucide-react';
import { toast } from 'sonner';

export const Programados = () => {
  const { user, isAdmin, isSoltador } = useAuth();
  const fileInputRef = useRef(null);
  const [vehicles, setVehicles] = useState([]);
  const [allVehicles, setAllVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState('release');
  const [updating, setUpdating] = useState(false);
  
  // Form data para programação manual
  const [programForm, setProgramForm] = useState({
    vehicleId: '',
    motorista: '',
    horario_programado: '',
    hora_inicio_jornada: '',
    hora_inicio_intervalo: '',
    hora_final_intervalo: '',
    hora_final_jornada: '',
    terminal: ''
  });

  // Dados importados
  const [importedData, setImportedData] = useState([]);
  const [showImportPreview, setShowImportPreview] = useState(false);

  // Admin pode programar, Soltador pode liberar
  const canProgram = isAdmin;
  const canRelease = isSoltador || isAdmin;

  const fetchVehicles = useCallback(async () => {
    try {
      const allData = await vehiclesService.list();
      const programados = allData
        .filter(v => v.status === 'programado')
        .sort((a, b) => {
          if (!a.horario_programado) return 1;
          if (!b.horario_programado) return -1;
          return a.horario_programado.localeCompare(b.horario_programado);
        });
      setVehicles(programados);
      setAllVehicles(allData.filter(v => v.status === 'disponivel'));
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
    const interval = setInterval(fetchVehicles, 5000);
    return () => clearInterval(interval);
  }, [fetchVehicles]);

  const handleRelease = async () => {
    if (!selectedVehicle || !canRelease) return;
    
    setUpdating(true);
    try {
      await vehiclesService.updateStatus(selectedVehicle.id, {
        status: 'disponivel',
        setor_atual: null,
        horario_programado: null,
        motorista: null,
        hora_inicio_jornada: null,
        hora_inicio_intervalo: null,
        hora_final_intervalo: null,
        hora_final_jornada: null,
        terminal: null
      });
      
      await logActivity(
        selectedVehicle,
        'STATUS',
        `Status: programado → disponivel | Liberado por ${user.name}`,
        user
      );
      
      toast.success(`Veículo ${selectedVehicle.numero} liberado!`);
      setDialogOpen(false);
      setSelectedVehicle(null);
      fetchVehicles();
    } catch (error) {
      toast.error('Erro ao liberar veículo');
    } finally {
      setUpdating(false);
    }
  };

  const handleProgramar = async () => {
    if (!programForm.vehicleId || !programForm.horario_programado || !canProgram) {
      toast.error('Selecione o veículo e informe o horário');
      return;
    }
    
    setUpdating(true);
    try {
      const vehicle = allVehicles.find(v => v.id === programForm.vehicleId);
      
      await vehiclesService.updateStatus(programForm.vehicleId, {
        status: 'programado',
        setor_atual: null,
        horario_programado: programForm.horario_programado,
        motorista: programForm.motorista || null,
        hora_inicio_jornada: programForm.hora_inicio_jornada || null,
        hora_inicio_intervalo: programForm.hora_inicio_intervalo || null,
        hora_final_intervalo: programForm.hora_final_intervalo || null,
        hora_final_jornada: programForm.hora_final_jornada || null,
        terminal: programForm.terminal || null
      });
      
      let details = `Status: disponivel → programado | Horário: ${programForm.horario_programado}`;
      if (programForm.motorista) details += ` | Motorista: ${programForm.motorista}`;
      if (programForm.terminal) details += ` | Terminal: ${programForm.terminal}`;
      
      await logActivity(vehicle, 'STATUS', details, user);
      
      toast.success(`Veículo ${vehicle?.numero} programado para ${programForm.horario_programado}!`);
      setDialogOpen(false);
      setProgramForm({
        vehicleId: '',
        motorista: '',
        horario_programado: '',
        hora_inicio_jornada: '',
        hora_inicio_intervalo: '',
        hora_final_intervalo: '',
        hora_final_jornada: '',
        terminal: ''
      });
      fetchVehicles();
    } catch (error) {
      toast.error('Erro ao programar veículo');
    } finally {
      setUpdating(false);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const lines = text.split('\n').filter(line => line.trim());
        
        // Pular cabeçalho se existir
        const dataLines = lines[0].toLowerCase().includes('motorista') ? lines.slice(1) : lines;
        
        const parsed = dataLines.map(line => {
          const parts = line.split(/[,;\t]/).map(p => p.trim());
          return {
            motorista: parts[0] || '',
            numero_veiculo: parts[1] || '',
            hora_inicio_jornada: parts[2] || '',
            hora_inicio_intervalo: parts[3] || '',
            hora_final_intervalo: parts[4] || '',
            hora_final_jornada: parts[5] || '',
            horario_programado: parts[6] || '',
            terminal: parts[7] || ''
          };
        }).filter(item => item.numero_veiculo);

        setImportedData(parsed);
        setShowImportPreview(true);
        toast.success(`${parsed.length} registros carregados`);
      } catch (error) {
        toast.error('Erro ao processar arquivo');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleImportConfirm = async () => {
    if (importedData.length === 0) return;
    
    setUpdating(true);
    let successCount = 0;
    let errorCount = 0;

    for (const item of importedData) {
      try {
        // Encontrar veículo pelo número
        const vehicle = allVehicles.find(v => v.numero === item.numero_veiculo);
        if (!vehicle) {
          errorCount++;
          continue;
        }

        await vehiclesService.updateStatus(vehicle.id, {
          status: 'programado',
          setor_atual: null,
          horario_programado: item.horario_programado,
          motorista: item.motorista,
          hora_inicio_jornada: item.hora_inicio_jornada,
          hora_inicio_intervalo: item.hora_inicio_intervalo,
          hora_final_intervalo: item.hora_final_intervalo,
          hora_final_jornada: item.hora_final_jornada,
          terminal: item.terminal
        });

        await logActivity(
          vehicle,
          'STATUS',
          `Programação importada | Horário: ${item.horario_programado} | Motorista: ${item.motorista}`,
          user
        );

        successCount++;
      } catch (error) {
        errorCount++;
      }
    }

    setShowImportPreview(false);
    setImportedData([]);
    fetchVehicles();
    
    if (successCount > 0) {
      toast.success(`${successCount} veículo(s) programado(s) com sucesso!`);
    }
    if (errorCount > 0) {
      toast.error(`${errorCount} veículo(s) não encontrado(s) ou com erro`);
    }
    
    setUpdating(false);
  };

  const openReleaseDialog = (vehicle) => {
    setSelectedVehicle(vehicle);
    setDialogType('release');
    setDialogOpen(true);
  };

  const openProgramDialog = () => {
    setProgramForm({
      vehicleId: '',
      motorista: '',
      horario_programado: '',
      hora_inicio_jornada: '',
      hora_inicio_intervalo: '',
      hora_final_intervalo: '',
      hora_final_jornada: '',
      terminal: ''
    });
    setDialogType('program');
    setDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="programados-page">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            Veículos com horário programado para saída
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="bg-blue-100 text-blue-800">
            <CalendarClock className="w-3 h-3 mr-1" />
            {vehicles.length} programado(s)
          </Badge>
          
          {/* Botões apenas para Admin */}
          {canProgram && (
            <>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".csv,.txt"
                className="hidden"
              />
              <Button 
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                data-testid="import-btn"
              >
                <Upload className="w-4 h-4 mr-2" />
                Importar
              </Button>
              <Button 
                onClick={openProgramDialog}
                className="bg-blue-600 hover:bg-blue-700"
                data-testid="program-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                Programar
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Info boxes */}
      {isSoltador && !isAdmin && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
          <p className="text-sm text-emerald-800">
            <strong>Soltador:</strong> Você pode liberar os veículos programados para saída.
          </p>
        </div>
      )}

      {vehicles.length === 0 ? (
        <Card className="bg-white border-slate-200">
          <CardContent className="p-12 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
            <h3 className="font-heading text-xl font-semibold text-slate-900 mb-2">
              Nenhum veículo programado
            </h3>
            <p className="text-slate-500">
              Não há veículos com horário de saída programado
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {vehicles.map(vehicle => (
            <Card 
              key={vehicle.id}
              className="vehicle-card-programado bg-white border-slate-200 shadow-sm card-hover"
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
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <CalendarClock className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
                
                <div className="space-y-2 mb-4">
                  {vehicle.motorista && (
                    <div className="flex items-center gap-2 text-sm">
                      <User className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-700">{vehicle.motorista}</span>
                    </div>
                  )}
                  {vehicle.terminal && (
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-700">{vehicle.terminal}</span>
                    </div>
                  )}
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

                {/* Jornada do motorista */}
                {(vehicle.hora_inicio_jornada || vehicle.hora_final_jornada) && (
                  <div className="p-2 bg-slate-50 rounded-lg mb-3 text-xs">
                    <p className="font-medium text-slate-600 mb-1">Jornada:</p>
                    <div className="grid grid-cols-2 gap-1 text-slate-500">
                      <span>Início: {vehicle.hora_inicio_jornada || '--:--'}</span>
                      <span>Int. início: {vehicle.hora_inicio_intervalo || '--:--'}</span>
                      <span>Int. fim: {vehicle.hora_final_intervalo || '--:--'}</span>
                      <span>Fim: {vehicle.hora_final_jornada || '--:--'}</span>
                    </div>
                  </div>
                )}

                {/* Horário Programado */}
                <div className="p-3 bg-blue-50 rounded-lg mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-blue-600 font-medium">HORÁRIO PROGRAMADO</span>
                    <Clock className="w-4 h-4 text-blue-500" />
                  </div>
                  <p className="font-heading text-3xl font-bold text-blue-700 mt-1">
                    {vehicle.horario_programado || '--:--'}
                  </p>
                </div>

                {canRelease && (
                  <Button 
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => openReleaseDialog(vehicle)}
                    data-testid={`release-btn-${vehicle.id}`}
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Liberar para Saída
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog de Liberação */}
      <Dialog open={dialogOpen && dialogType === 'release'} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Liberar Veículo</DialogTitle>
            <DialogDescription>
              Confirmar liberação do veículo para saída?
            </DialogDescription>
          </DialogHeader>
          
          {selectedVehicle && (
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
                {selectedVehicle.motorista && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500">Motorista</span>
                    <span className="text-sm">{selectedVehicle.motorista}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Horário</span>
                  <span className="text-sm font-bold text-blue-600">{selectedVehicle.horario_programado}</span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleRelease} 
              disabled={updating}
              className="bg-emerald-600 hover:bg-emerald-700"
              data-testid="confirm-release-btn"
            >
              {updating ? 'Liberando...' : 'Confirmar Liberação'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de Programação Manual */}
      <Dialog open={dialogOpen && dialogType === 'program'} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Programar Veículo</DialogTitle>
            <DialogDescription>
              Preencha os dados da programação
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto">
            <div className="space-y-2">
              <Label>Veículo Disponível</Label>
              <Select 
                value={programForm.vehicleId} 
                onValueChange={(v) => setProgramForm({...programForm, vehicleId: v})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o veículo" />
                </SelectTrigger>
                <SelectContent>
                  {allVehicles.map(v => (
                    <SelectItem key={v.id} value={v.id}>
                      <span className="font-bold">{v.numero}</span> - {v.placa}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Nome do Motorista</Label>
              <Input
                value={programForm.motorista}
                onChange={(e) => setProgramForm({...programForm, motorista: e.target.value})}
                placeholder="Nome completo do motorista"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Hora Início Jornada</Label>
                <Input
                  type="time"
                  value={programForm.hora_inicio_jornada}
                  onChange={(e) => setProgramForm({...programForm, hora_inicio_jornada: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Hora Início Intervalo</Label>
                <Input
                  type="time"
                  value={programForm.hora_inicio_intervalo}
                  onChange={(e) => setProgramForm({...programForm, hora_inicio_intervalo: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Hora Final Intervalo</Label>
                <Input
                  type="time"
                  value={programForm.hora_final_intervalo}
                  onChange={(e) => setProgramForm({...programForm, hora_final_intervalo: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Hora Final Jornada</Label>
                <Input
                  type="time"
                  value={programForm.hora_final_jornada}
                  onChange={(e) => setProgramForm({...programForm, hora_final_jornada: e.target.value})}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Hora Programada do Veículo *</Label>
              <Input
                type="time"
                value={programForm.horario_programado}
                onChange={(e) => setProgramForm({...programForm, horario_programado: e.target.value})}
                className="text-lg"
              />
            </div>

            <div className="space-y-2">
              <Label>Terminal</Label>
              <Input
                value={programForm.terminal}
                onChange={(e) => setProgramForm({...programForm, terminal: e.target.value})}
                placeholder="Ex: Terminal Central"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleProgramar} 
              disabled={updating || !programForm.vehicleId || !programForm.horario_programado}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {updating ? 'Programando...' : 'Programar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de Preview de Importação */}
      <Dialog open={showImportPreview} onOpenChange={setShowImportPreview}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-blue-500" />
              Preview da Importação
            </DialogTitle>
            <DialogDescription>
              Verifique os dados antes de confirmar a importação
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 max-h-[50vh] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Motorista</TableHead>
                  <TableHead>Nº Veículo</TableHead>
                  <TableHead>Início</TableHead>
                  <TableHead>Int. Início</TableHead>
                  <TableHead>Int. Fim</TableHead>
                  <TableHead>Fim</TableHead>
                  <TableHead>Hora Prog Gar</TableHead>
                  <TableHead>Hora Prog Viagem</TableHead>
                  <TableHead>Terminal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {importedData.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell>{item.motorista}</TableCell>
                    <TableCell className="font-bold">{item.numero_veiculo}</TableCell>
                    <TableCell>{item.hora_inicio_jornada}</TableCell>
                    <TableCell>{item.hora_inicio_intervalo}</TableCell>
                    <TableCell>{item.hora_final_intervalo}</TableCell>
                    <TableCell>{item.hora_final_jornada}</TableCell>
                    <TableCell className="font-bold text-blue-600">{item.horario_programado}</TableCell>
                    <TableCell>{item.terminal}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
            <strong>Formato esperado (CSV/TXT):</strong><br/>
            Motorista, Nº Veículo, Hora Início Jornada, Hora Início Intervalo, Hora Final Intervalo, Hora Final Jornada, Hora Programada, Terminal
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowImportPreview(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleImportConfirm} 
              disabled={updating || importedData.length === 0}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {updating ? 'Importando...' : `Importar ${importedData.length} Registro(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
