import { useState, useEffect, useCallback } from 'react';
import { usersService } from '../lib/firebaseServices';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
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
  Trash2, 
  Search,
  Users as UsersIcon,
  Shield,
  UserCog,
  Eye,
  RefreshCw,
  ClipboardCheck
} from 'lucide-react';
import { toast } from 'sonner';

const roleLabels = {
  admin: 'Administrador',
  programador: 'Programador',
  soltador: 'Soltador',
  fiscal: 'Fiscal'
};

const roleColors = {
  admin: 'bg-purple-100 text-purple-800',
  programador: 'bg-blue-100 text-blue-800',
  soltador: 'bg-slate-100 text-slate-800',
  fiscal: 'bg-orange-100 text-orange-800'
};

const roleIcons = {
  admin: Shield,
  programador: UserCog,
  soltador: Eye,
  fiscal: ClipboardCheck
};

export const Usuarios = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState('delete');
  const [selectedUser, setSelectedUser] = useState(null);
  const [newRole, setNewRole] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await usersService.list();
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openRoleDialog = (user) => {
    setSelectedUser(user);
    setNewRole(user.role);
    setDialogType('role');
    setDialogOpen(true);
  };

  const openDeleteDialog = (user) => {
    setSelectedUser(user);
    setDialogType('delete');
    setDialogOpen(true);
  };

  const handleUpdateRole = async () => {
    if (!selectedUser || !newRole) return;
    setSubmitting(true);
    try {
      await usersService.updateRole(selectedUser.id, newRole);
      toast.success('Perfil atualizado com sucesso!');
      setDialogOpen(false);
      fetchUsers();
    } catch (error) {
      toast.error('Erro ao atualizar perfil');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      await usersService.delete(selectedUser.id);
      toast.success('Usuário excluído com sucesso!');
      setDialogOpen(false);
      fetchUsers();
    } catch (error) {
      toast.error('Erro ao excluir usuário');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="usuarios-page">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar usuário..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
            data-testid="search-input"
          />
        </div>
        <Button onClick={fetchUsers} variant="outline" className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Atualizar
        </Button>
      </div>

      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
        <p className="text-sm text-amber-800">
          <strong>Nota:</strong> Para criar novos usuários, acesse o Firebase Console {`>`} Authentication {`>`} Add user.
          Depois, atualize o perfil (role) aqui clicando no badge do usuário.
        </p>
      </div>

      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="font-heading text-lg font-semibold tracking-tight flex items-center gap-2">
            <UsersIcon className="w-5 h-5" />
            Usuários do Sistema
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-200">
                  <TableHead className="font-semibold">Nome</TableHead>
                  <TableHead className="font-semibold">Email</TableHead>
                  <TableHead className="font-semibold">Perfil</TableHead>
                  <TableHead className="font-semibold text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-slate-500">
                      Nenhum usuário encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => {
                    const RoleIcon = roleIcons[user.role] || Eye;
                    const isCurrentUser = user.id === currentUser?.id;
                    return (
                      <TableRow 
                        key={user.id} 
                        className="border-slate-100 table-row-hover"
                        data-testid={`user-row-${user.id}`}
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                              <span className="text-sm font-medium text-slate-600">
                                {user.name?.charAt(0).toUpperCase() || '?'}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium">{user.name || 'Sem nome'}</p>
                              {isCurrentUser && (
                                <span className="text-xs text-slate-500">(você)</span>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-slate-600">{user.email}</TableCell>
                        <TableCell>
                          <Badge 
                            className={`${roleColors[user.role] || roleColors.soltador} cursor-pointer hover:opacity-80`}
                            onClick={() => openRoleDialog(user)}
                          >
                            <RoleIcon className="w-3 h-3 mr-1" />
                            {roleLabels[user.role] || 'Soltador'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {!isCurrentUser && (
                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => openDeleteDialog(user)}
                              data-testid={`delete-btn-${user.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">
              {dialogType === 'role' ? 'Alterar Perfil' : 'Excluir Usuário'}
            </DialogTitle>
            <DialogDescription>
              {dialogType === 'role' 
                ? 'Selecione o novo perfil do usuário'
                : 'Esta ação não pode ser desfeita'
              }
            </DialogDescription>
          </DialogHeader>
          
          {dialogType === 'role' && selectedUser && (
            <div className="space-y-4 py-4">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-500">Usuário</p>
                <p className="font-medium">{selectedUser.name}</p>
                <p className="text-sm text-slate-500">{selectedUser.email}</p>
              </div>
              
              <div className="space-y-2">
                <Select value={newRole} onValueChange={setNewRole}>
                  <SelectTrigger data-testid="select-role">
                    <SelectValue placeholder="Selecione o perfil" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrador</SelectItem>
                    <SelectItem value="programador">Programador</SelectItem>
                    <SelectItem value="soltador">Soltador</SelectItem>
                    <SelectItem value="fiscal">Fiscal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {dialogType === 'delete' && selectedUser && (
            <div className="py-4">
              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                <p className="text-sm text-red-800 mb-2">
                  Você está prestes a excluir o usuário:
                </p>
                <p className="font-medium text-red-900">
                  {selectedUser.name}
                </p>
                <p className="text-sm text-red-700">
                  {selectedUser.email}
                </p>
                <p className="text-xs text-red-600 mt-2">
                  Nota: Isso remove apenas do Firestore. O usuário ainda existe no Firebase Auth.
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            {dialogType === 'role' && (
              <Button onClick={handleUpdateRole} disabled={submitting} className="bg-slate-900 hover:bg-slate-800" data-testid="submit-role">
                {submitting ? 'Salvando...' : 'Salvar'}
              </Button>
            )}
            {dialogType === 'delete' && (
              <Button onClick={handleDelete} disabled={submitting} variant="destructive" data-testid="submit-delete">
                {submitting ? 'Excluindo...' : 'Excluir'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
