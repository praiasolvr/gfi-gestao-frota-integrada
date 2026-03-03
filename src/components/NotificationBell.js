import { useState, useEffect, useCallback } from 'react';
import { logsService } from '../lib/firebaseServices';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from './ui/popover';
import { ScrollArea } from './ui/scroll-area';
import { 
  Bell, 
  CheckCircle2, 
  Bus,
  Clock
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [lastSeenTimestamp, setLastSeenTimestamp] = useState(() => {
    return localStorage.getItem('lastSeenNotification') || new Date(0).toISOString();
  });

  const fetchNotifications = useCallback(async () => {
    try {
      const logs = await logsService.list({ limit: 50 });
      // Filtrar apenas liberações (status mudou para disponível)
      const releaseNotifications = logs.filter(log => 
        log.action === 'STATUS' && 
        log.details?.includes('→ disponivel')
      );
      
      setNotifications(releaseNotifications.slice(0, 20));
      
      // Contar não lidos
      const unread = releaseNotifications.filter(
        n => n.timestamp && new Date(n.timestamp) > new Date(lastSeenTimestamp)
      ).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  }, [lastSeenTimestamp]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const handleOpenChange = (isOpen) => {
    setOpen(isOpen);
    if (isOpen && notifications.length > 0) {
      const newTimestamp = notifications[0].timestamp || new Date().toISOString();
      setLastSeenTimestamp(newTimestamp);
      localStorage.setItem('lastSeenNotification', newTimestamp);
      setUnreadCount(0);
    }
  };

  const clearAll = () => {
    const newTimestamp = new Date().toISOString();
    setLastSeenTimestamp(newTimestamp);
    localStorage.setItem('lastSeenNotification', newTimestamp);
    setUnreadCount(0);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="relative"
          data-testid="notification-bell"
        >
          <Bell className="w-5 h-5 text-slate-600" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent 
        className="w-80 p-0" 
        align="end"
        data-testid="notification-popover"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span className="font-medium text-sm">Veículos Liberados</span>
          </div>
          {notifications.length > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 text-xs text-slate-500 hover:text-slate-700"
              onClick={clearAll}
            >
              Limpar
            </Button>
          )}
        </div>
        
        <ScrollArea className="h-[300px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 px-4">
              <Bell className="w-10 h-10 text-slate-300 mb-3" />
              <p className="text-sm text-slate-500 text-center">
                Nenhuma liberação recente
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((notification) => {
                const isNew = notification.timestamp && new Date(notification.timestamp) > new Date(lastSeenTimestamp);
                return (
                  <div 
                    key={notification.id}
                    className={`px-4 py-3 hover:bg-slate-50 transition-colors ${isNew ? 'bg-emerald-50/50' : ''}`}
                    data-testid={`notification-${notification.id}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isNew ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                        <Bus className={`w-4 h-4 ${isNew ? 'text-emerald-600' : 'text-slate-500'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-heading text-base font-bold text-slate-900">
                            {notification.vehicle_numero}
                          </span>
                          <span className="font-mono text-xs text-slate-500">
                            {notification.vehicle_placa}
                          </span>
                          {isNew && (
                            <Badge className="bg-emerald-500 text-white text-[10px] px-1.5 py-0">
                              NOVO
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-emerald-600 font-medium mb-1">
                          Liberado para operação
                        </p>
                        <div className="flex items-center gap-1 text-xs text-slate-400">
                          <Clock className="w-3 h-3" />
                          <span>
                            {notification.timestamp 
                              ? formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true, locale: ptBR })
                              : 'agora'
                            }
                          </span>
                          <span className="mx-1">•</span>
                          <span>por {notification.user_name}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};
