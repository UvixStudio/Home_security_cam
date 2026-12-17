import { t } from '@/lib/strings';
import { useEffect, useState } from 'react';
import BottomNav from '@/components/BottomNav';
import Home from '@/screens/Home';
import AddDevice from '@/screens/AddDevice';
import CameraView from '@/screens/CameraView';
import SettingsScreen from '@/screens/SettingsScreen';
import { loadDevices, saveDevices } from '@/lib/devices';

export default function App() {
  const [devices, setDevices] = useState(loadDevices);
  const [screen, setScreen] = useState('home');
  const [open, setOpen] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2000);
    return () => clearTimeout(timer);
  }, [toast]);

  function update(next) {
    saveDevices(next);
    setDevices(next);
  }

  function add(device) {
    update([...devices, device]);
    setScreen('home');
    setToast(t.device.added(device.name));
  }

  function remove(device) {
    update(devices.filter((d) => d.id !== device.id));
    setOpen(null);
  }

  function change(device) {
    update(devices.map((d) => (d.id === device.id ? device : d)));
    setOpen(device);
  }

  return (
    <div className="app-bg mx-auto min-h-dvh max-w-md pb-32">
      {screen === 'home' && <Home devices={devices} onOpen={setOpen} onToast={setToast} />}
      {screen === 'add' && <AddDevice onAdd={add} onToast={setToast} />}
      {screen === 'settings' && <SettingsScreen />}

      {open && <CameraView device={open} onBack={() => setOpen(null)} onRemove={() => remove(open)} onChange={change} onToast={setToast} />}

      {toast && (
        <div className="fixed inset-x-0 bottom-28 z-[60] flex justify-center px-4">
          <div className="rounded-full bg-foreground px-5 py-3 text-sm text-background shadow-lg">{toast}</div>
        </div>
      )}

      {!open && <BottomNav screen={screen} go={setScreen} />}
    </div>
  );
}
