import { useState, useEffect, useCallback, useRef } from 'react';
import { vehiclesService, logActivity } from '../lib/firebaseServices';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { 
  Plus, 
  Pencil, 
  Trash2, 
  Search,
  Snowflake,
  CheckCircle2,
  Wrench,
  CalendarClock,
  AlertCircle,
  Upload,
  FileSpreadsheet,
  Car
} from 'lucide-react';
import { toast } from 'sonner';

const statusLabels = {
  disponivel: 'Disponível',
  manutencao: 'Manutenção',
  programado: 'Programado',
  bloqueado: 'Bloqueado'
};

const statusColors = {
  disponivel: 'bg-emerald-100 text-emerald-800',
  manutencao: 'bg-amber-100 text-amber-800',
  programado: 'bg-blue-100 text-blue-800',
  bloqueado: 'bg-red-100 text-red-800'
};

const statusIcons = {
  disponivel: CheckCircle2,
  manutencao: Wrench,
  programado: CalendarClock,
  bloqueado: AlertCircle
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

const vehicleTypes = ['Ônibus Urbano', 'Ônibus Rodoviário', 'Micro-ônibus', 'Van'];
const vehicleCategories = [
  { value: 'linha', label: 'Linha' },
  { value: 'reserva', label: 'Reserva' }
];
const sectors = Object.keys(sectorLabels);

const initialFormData = {
  numero: '',
  placa: '',
  tipo: '',
  ar_condicionado: false,
  carroceria: '',
  categoria: 'linha',
  veiculo_substituto: ''
};

export const Veiculos = () => {
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategoria, setFilterCategoria] = useState('all');
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState('create');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [statusData, setStatusData] = useState({ status: '', setor_atual: '', horario_programado: '' });
  const [submitting, setSubmitting] = useState(false);

  // Importação
  const [importedData, setImportedData] = useState([]);
  const [showImportPreview, setShowImportPreview] = useState(false);

  const fetchVehicles = useCallback(async () => {
    try {
      let allVehicles = await vehiclesService.list();
      if (filterStatus !== 'all') {
        allVehicles = allVehicles.filter(v => v.status === filterStatus);
      }
      if (filterCategoria !== 'all') {
        allVehicles = allVehicles.filter(v => v.categoria === filterCategoria);
      }
      setVehicles(allVehicles);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterCategoria]);

  useEffect(() => {
    fetchVehicles();
    const interval = setInterval(fetchVehicles, 5000);
    return () => clearInterval(interval);
  }, [fetchVehicles]);

  const filteredVehicles = vehicles.filter(v => 
    v.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.placa?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.tipo?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Lista de veículos para ser substituto (apenas veículos de linha)
  const vehiclesForSubstitute = vehicles.filter(v => v.categoria === 'linha' && v.id !== formData.id);

  const openCreateDialog = () => {
    setFormData(initialFormData);
    setDialogType('create');
    setDialogOpen(true);
  };

  const openEditDialog = (vehicle) => {
    setSelectedVehicle(vehicle);
    setFormData({
      numero: vehicle.numero || '',
      placa: vehicle.placa || '',
      tipo: vehicle.tipo || '',
      ar_condicionado: vehicle.ar_condicionado || false,
      carroceria: vehicle.carroceria || '',
      categoria: vehicle.categoria || 'linha',
      veiculo_substituto: vehicle.veiculo_substituto || ''
    });
    setDialogType('edit');
    setDialogOpen(true);
  };

  const openStatusDialog = (vehicle) => {
    setSelectedVehicle(vehicle);
    setStatusData({
      status: vehicle.status,
      setor_atual: vehicle.setor_atual || '',
      horario_programado: vehicle.horario_programado || ''
    });
    setDialogType('status');
    setDialogOpen(true);
  };

  const openDeleteDialog = (vehicle) => {
    setSelectedVehicle(vehicle);
    setDialogType('delete');
    setDialogOpen(true);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const newVehicle = await vehiclesService.create({
        ...formData,
        categoria: formData.categoria || 'linha'
      });
      await logActivity(
        { id: newVehicle.id, numero: formData.numero, placa: formData.placa },
        'CADASTRO',
        `Veículo cadastrado no sistema | Categoria: ${formData.categoria}`,
        user
      );
      toast.success('Veículo cadastrado com sucesso!');
      setDialogOpen(false);
      fetchVehicles();
    } catch (error) {
      toast.error('Erro ao cadastrar veículo');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedVehicle) return;
    setSubmitting(true);
    try {
      await vehiclesService.update(selectedVehicle.id, formData);
      await logActivity(selectedVehicle, 'ATUALIZAÇÃO', 'Dados do veículo atualizados', user);
      toast.success('Veículo atualizado com sucesso!');
      setDialogOpen(false);
      fetchVehicles();
    } catch (error) {
      toast.error('Erro ao atualizar veículo');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedVehicle) return;
    setSubmitting(true);
    try {
      const oldStatus = selectedVehicle.status;
      await vehiclesService.updateStatus(selectedVehicle.id, statusData);
      
      let details = `Status: ${oldStatus} → ${statusData.status}`;
      if (statusData.setor_atual) details += ` | Setor: ${statusData.setor_atual}`;
      if (statusData.horario_programado) details += ` | Horário: ${statusData.horario_programado}`;
      
      await logActivity(selectedVehicle, 'STATUS', details, user);
      toast.success('Status atualizado com sucesso!');
      setDialogOpen(false);
      fetchVehicles();
    } catch (error) {
      toast.error('Erro ao atualizar status');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedVehicle) return;
    setSubmitting(true);
    try {
      await logActivity(selectedVehicle, 'EXCLUSÃO', 'Veículo removido do sistema', user);
      await vehiclesService.delete(selectedVehicle.id);
      toast.success('Veículo excluído com sucesso!');
      setDialogOpen(false);
      fetchVehicles();
    } catch (error) {
      toast.error('Erro ao excluir veículo');
    } finally {
      setSubmitting(false);
    }
  };

  // Importação de veículos
  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const lines = text.split('\n').filter(line => line.trim());
        
        // Pular cabeçalho se existir
        const dataLines = lines[0].toLowerCase().includes('numero') ? lines.slice(1) : lines;
        
        const parsed = dataLines.map(line => {
          const parts = line.split(/[,;\t]/).map(p => p.trim());
          return {
            numero: parts[0] || '',
            placa: parts[1] || '',
            tipo: parts[2] || 'Ônibus Urbano',
            ar_condicionado: parts[3]?.toLowerCase() === 'sim' || parts[3]?.toLowerCase() === 'true',
            carroceria: parts[4] || '',
            categoria: parts[5]?.toLowerCase() === 'reserva' ? 'reserva' : 'linha',
            veiculo_substituto: parts[6] || ''
          };
        }).filter(item => item.numero && item.placa);

        setImportedData(parsed);
        setShowImportPreview(true);
        toast.success(`${parsed.length} veículos carregados`);
      } catch (error) {
        toast.error('Erro ao processar arquivo');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleImportConfirm = async () => {
    if (importedData.length === 0) return;
    
    setSubmitting(true);
    let successCount = 0;
    let errorCount = 0;

    for (const item of importedData) {
      try {
        const newVehicle = await vehiclesService.create({
          ...item,
          status: 'disponivel'
        });

        await logActivity(
          { id: newVehicle.id, numero: item.numero, placa: item.placa },
          'CADASTRO',
          `Veículo importado | Categoria: ${item.categoria}`,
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
      toast.success(`${successCount} veículo(s) importado(s) com sucesso!`);
    }
    if (errorCount > 0) {
      toast.error(`${errorCount} veículo(s) com erro na importação`);
    }
    
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="veiculos-page">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar veículo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              data-testid="search-input"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-full sm:w-40" data-testid="status-filter">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos Status</SelectItem>
              <SelectItem value="disponivel">Disponível</SelectItem>
              <SelectItem value="manutencao">Manutenção</SelectItem>
              <SelectItem value="programado">Programado</SelectItem>
              <SelectItem value="bloqueado">Bloqueado</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterCategoria} onValueChange={setFilterCategoria}>
            <SelectTrigger className="w-full sm:w-32" data-testid="categoria-filter">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="linha">Linha</SelectItem>
              <SelectItem value="reserva">Reserva</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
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
            data-testid="import-vehicles-btn"
          >
            <Upload className="w-4 h-4 mr-2" />
            Importar
          </Button>
          <Button onClick={openCreateDialog} className="bg-slate-900 hover:bg-slate-800" data-testid="add-vehicle-btn">
            <Plus className="w-4 h-4 mr-2" />
            Novo Veículo
          </Button>
        </div>
      </div>

      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="font-heading text-lg font-semibold tracking-tight">
            Frota Cadastrada ({filteredVehicles.length} veículos)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-200">
                  <TableHead className="font-semibold">Número</TableHead>
                  <TableHead className="font-semibold">Placa</TableHead>
                  <TableHead className="font-semibold">Tipo</TableHead>
                  <TableHead className="font-semibold">Categoria</TableHead>
                  <TableHead className="font-semibold">Substituto</TableHead>
                  <TableHead className="font-semibold">A/C</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVehicles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                      Nenhum veículo encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredVehicles.map((vehicle) => {
                    const StatusIcon = statusIcons[vehicle.status] || CheckCircle2;
                    const substituto = vehicles.find(v => v.numero === vehicle.veiculo_substituto);
                    return (
                      <TableRow 
                        key={vehicle.id} 
                        className="border-slate-100 table-row-hover"
                        data-testid={`vehicle-row-${vehicle.id}`}
                      >
                        <TableCell className="font-heading text-lg font-bold">
                          {vehicle.numero}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {vehicle.placa}
                        </TableCell>
                        <TableCell>{vehicle.tipo}</TableCell>
                        <TableCell>
                          <Badge className={vehicle.categoria === 'reserva' ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-800'}>
                            {vehicle.categoria === 'reserva' ? 'Reserva' : 'Linha'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {vehicle.veiculo_substituto ? (
                            <span className="font-mono text-sm">{vehicle.veiculo_substituto}</span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {vehicle.ar_condicionado ? (
                            <Snowflake className="w-4 h-4 text-blue-500" />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            className={`${statusColors[vehicle.status]} cursor-pointer hover:opacity-80`}
                            onClick={() => openStatusDialog(vehicle)}
                          >
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {statusLabels[vehicle.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => openEditDialog(vehicle)}
                              data-testid={`edit-btn-${vehicle.id}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => openDeleteDialog(vehicle)}
                              data-testid={`delete-btn-${vehicle.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialog Create/Edit */}
      <Dialog open={dialogOpen && (dialogType === 'create' || dialogType === 'edit')} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">
              {dialogType === 'create' ? 'Novo Veículo' : 'Editar Veículo'}
            </DialogTitle>
            <DialogDescription>
              {dialogType === 'create' ? 'Preencha os dados do novo veículo' : 'Altere os dados do veículo'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="numero">Número *</Label>
                <Input
                  id="numero"
                  value={formData.numero}
                  onChange={(e) => setFormData({...formData, numero: e.target.value})}
                  placeholder="001"
                  data-testid="input-numero"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="placa">Placa *</Label>
                <Input
                  id="placa"
                  value={formData.placa}
                  onChange={(e) => setFormData({...formData, placa: e.target.value.toUpperCase()})}
                  placeholder="ABC-1234"
                  data-testid="input-placa"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="tipo">Tipo</Label>
              <Select value={formData.tipo} onValueChange={(v) => setFormData({...formData, tipo: v})}>
                <SelectTrigger data-testid="select-tipo">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  {vehicleTypes.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="carroceria">Carroceria</Label>
              <Input
                id="carroceria"
                value={formData.carroceria}
                onChange={(e) => setFormData({...formData, carroceria: e.target.value})}
                placeholder="Marcopolo Torino"
                data-testid="input-carroceria"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Select value={formData.categoria} onValueChange={(v) => setFormData({...formData, categoria: v})}>
                  <SelectTrigger data-testid="select-categoria">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicleCategories.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Veículo Substituto</Label>
                <Select 
                  value={formData.veiculo_substituto || "none"} 
                  onValueChange={(v) => setFormData({...formData, veiculo_substituto: v === "none" ? "" : v})}
                >
                  <SelectTrigger data-testid="select-substituto">
                    <SelectValue placeholder="Nenhum" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {vehiclesForSubstitute.map(v => (
                      <SelectItem key={v.id} value={v.numero}>
                        {v.numero} - {v.placa}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <Label htmlFor="ar" className="cursor-pointer">Ar Condicionado</Label>
              <Switch
                id="ar"
                checked={formData.ar_condicionado}
                onCheckedChange={(checked) => setFormData({...formData, ar_condicionado: checked})}
                data-testid="switch-ar"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            {dialogType === 'create' ? (
              <Button onClick={handleCreate} disabled={submitting} className="bg-slate-900 hover:bg-slate-800" data-testid="submit-create">
                {submitting ? 'Cadastrando...' : 'Cadastrar'}
              </Button>
            ) : (
              <Button onClick={handleEdit} disabled={submitting} className="bg-slate-900 hover:bg-slate-800" data-testid="submit-edit">
                {submitting ? 'Salvando...' : 'Salvar'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Status */}
      <Dialog open={dialogOpen && dialogType === 'status'} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Atualizar Status</DialogTitle>
            <DialogDescription>Selecione o novo status do veículo</DialogDescription>
          </DialogHeader>
          
          {selectedVehicle && (
            <div className="space-y-4 py-4">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-500">Veículo</p>
                <p className="font-heading text-xl font-bold">{selectedVehicle.numero} - {selectedVehicle.placa}</p>
              </div>
              
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={statusData.status} onValueChange={(v) => setStatusData({...statusData, status: v})}>
                  <SelectTrigger data-testid="select-status">
                    <SelectValue placeholder="Selecione o status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="disponivel">Disponível</SelectItem>
                    <SelectItem value="manutencao">Manutenção</SelectItem>
                    <SelectItem value="programado">Programado</SelectItem>
                    <SelectItem value="bloqueado">Bloqueado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {statusData.status === 'manutencao' && (
                <div className="space-y-2">
                  <Label>Setor</Label>
                  <Select value={statusData.setor_atual} onValueChange={(v) => setStatusData({...statusData, setor_atual: v})}>
                    <SelectTrigger data-testid="select-setor">
                      <SelectValue placeholder="Selecione o setor" />
                    </SelectTrigger>
                    <SelectContent>
                      {sectors.map(sector => (
                        <SelectItem key={sector} value={sector}>{sectorLabels[sector]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              
              {statusData.status === 'programado' && (
                <div className="space-y-2">
                  <Label>Horário Programado</Label>
                  <Input
                    type="time"
                    value={statusData.horario_programado}
                    onChange={(e) => setStatusData({...statusData, horario_programado: e.target.value})}
                    data-testid="input-horario"
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleStatusUpdate} disabled={submitting} className="bg-blue-600 hover:bg-blue-700" data-testid="submit-status">
              {submitting ? 'Atualizando...' : 'Atualizar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Delete */}
      <Dialog open={dialogOpen && dialogType === 'delete'} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Excluir Veículo</DialogTitle>
            <DialogDescription>Esta ação não pode ser desfeita</DialogDescription>
          </DialogHeader>
          
          {selectedVehicle && (
            <div className="py-4">
              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                <p className="text-sm text-red-800 mb-2">Você está prestes a excluir o veículo:</p>
                <p className="font-heading text-xl font-bold text-red-900">
                  {selectedVehicle.numero} - {selectedVehicle.placa}
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleDelete} disabled={submitting} variant="destructive" data-testid="submit-delete">
              {submitting ? 'Excluindo...' : 'Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Import Preview */}
      <Dialog open={showImportPreview} onOpenChange={setShowImportPreview}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-slate-500" />
              Preview da Importação de Veículos
            </DialogTitle>
            <DialogDescription>
              Verifique os dados antes de confirmar a importação
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 max-h-[50vh] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número</TableHead>
                  <TableHead>Placa</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>A/C</TableHead>
                  {/* <TableHead>Carroceria</TableHead> */}
                  {/* <TableHead>Categoria</TableHead> */}
                  {/* <TableHead>Substituto</TableHead> */}
                </TableRow>
              </TableHeader>
              <TableBody>
                {importedData.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-bold">{item.numero}</TableCell>
                    <TableCell className="font-mono">{item.placa}</TableCell>
                    <TableCell>{item.tipo}</TableCell>
                    <TableCell>{item.ar_condicionado ? 'SIM' : 'NÃO'}</TableCell>
                    {/* <TableCell>{item.carroceria}</TableCell> */}
                    {/* <TableCell>
                      <Badge className={item.categoria === 'reserva' ? 'bg-purple-100 text-purple-800' : 'bg-slate-100'}>
                        {item.categoria === 'reserva' ? 'Reserva' : 'Linha'}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.veiculo_substituto || '-'}</TableCell> */}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
            <strong>Formato esperado (CSV/TXT):</strong><br/>
            Número, Placa, Tipo, A/C (sim/não), Carroceria, Categoria (linha/reserva), Substituto
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowImportPreview(false)}>Cancelar</Button>
            <Button 
              onClick={handleImportConfirm} 
              disabled={submitting || importedData.length === 0}
              className="bg-slate-900 hover:bg-slate-800"
            >
              {submitting ? 'Importando...' : `Importar ${importedData.length} Veículo(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
