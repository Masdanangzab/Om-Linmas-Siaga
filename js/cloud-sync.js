(() => {
  'use strict';

  const APP_KEY = 'om_linmas_siaga_v3';
  const CONFIG_KEY = 'om_linmas_cloud_config_v1';
  const LAST_SYNC_KEY = 'om_linmas_cloud_last_sync_v1';
  const DEFAULT_WORKSPACE = 'tanah-bumbu';

  const $ = (selector) => document.querySelector(selector);
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  let client = null;
  let config = null;
  let session = null;
  let lastRemoteUpdatedAt = null;
  let applyingRemote = false;
  let pushTimer = null;
  let pollingTimer = null;
  let iframeLoaded = false;

  function setStatus(message, type = 'info') {
    const el = $('#cloudStatus');
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
  }

  function show(panelId) {
    ['setupPanel', 'loginPanel', 'loadingPanel', 'appPanel'].forEach((id) => {
      const el = $('#' + id);
      if (el) el.hidden = id !== panelId;
    });
  }

  function readConfig() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null');
      if (!parsed?.url || !parsed?.key) return null;
      return {
        url: String(parsed.url).trim().replace(/\/$/, ''),
        key: String(parsed.key).trim(),
        workspace: String(parsed.workspace || DEFAULT_WORKSPACE).trim() || DEFAULT_WORKSPACE,
      };
    } catch {
      return null;
    }
  }

  function saveConfig(next) {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
  }

  function initClient() {
    if (!config) throw new Error('Konfigurasi Supabase belum tersedia.');
    if (!window.supabase?.createClient) throw new Error('Library Supabase gagal dimuat. Periksa koneksi internet.');
    client = window.supabase.createClient(config.url, config.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  function localState() {
    const raw = localStorage.getItem(APP_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  async function ensureCloudRow() {
    const { data, error } = await client
      .from('cloud_state')
      .select('workspace_id,state,updated_at')
      .eq('workspace_id', config.workspace)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      const current = localState();
      if (!current) return null;
      const { data: created, error: createError } = await client
        .from('cloud_state')
        .upsert({
          workspace_id: config.workspace,
          state: current,
          updated_by: session.user.id,
        }, { onConflict: 'workspace_id' })
        .select('workspace_id,state,updated_at')
        .single();
      if (createError) throw createError;
      return created;
    }

    return data;
  }

  async function pullRemote({ reload = false } = {}) {
    if (!client || !session || !navigator.onLine) return false;

    const { data, error } = await client
      .from('cloud_state')
      .select('workspace_id,state,updated_at')
      .eq('workspace_id', config.workspace)
      .maybeSingle();

    if (error) throw error;
    if (!data?.state) return false;

    const remoteTime = data.updated_at ? Date.parse(data.updated_at) : 0;
    const knownTime = lastRemoteUpdatedAt ? Date.parse(lastRemoteUpdatedAt) : 0;
    if (lastRemoteUpdatedAt && remoteTime <= knownTime) return false;

    applyingRemote = true;
    try {
      localStorage.setItem(APP_KEY, JSON.stringify(data.state));
      localStorage.setItem(LAST_SYNC_KEY, data.updated_at || new Date().toISOString());
      lastRemoteUpdatedAt = data.updated_at || new Date().toISOString();
      setStatus('Cloud tersinkron • ' + new Date(lastRemoteUpdatedAt).toLocaleTimeString('id-ID'), 'ok');
    } finally {
      await sleep(50);
      applyingRemote = false;
    }

    if (reload && iframeLoaded) {
      const frame = $('#appFrame');
      if (frame?.contentWindow) frame.contentWindow.location.reload();
    }
    return true;
  }

  async function pushLocal() {
    if (!client || !session) return;
    if (!navigator.onLine) {
      setStatus('Offline • perubahan menunggu sinkronisasi', 'warn');
      return;
    }

    const state = localState();
    if (!state) return;

    setStatus('Menyinkronkan ke cloud…', 'info');
    const { data, error } = await client
      .from('cloud_state')
      .upsert({
        workspace_id: config.workspace,
        state,
        updated_by: session.user.id,
      }, { onConflict: 'workspace_id' })
      .select('updated_at')
      .single();

    if (error) throw error;
    lastRemoteUpdatedAt = data?.updated_at || new Date().toISOString();
    localStorage.setItem(LAST_SYNC_KEY, lastRemoteUpdatedAt);
    setStatus('Cloud tersinkron • ' + new Date(lastRemoteUpdatedAt).toLocaleTimeString('id-ID'), 'ok');
  }

  function queuePush() {
    if (applyingRemote) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushLocal().catch((error) => {
        console.error('[OM Cloud] push failed', error);
        setStatus('Gagal sinkron: ' + (error.message || 'koneksi cloud bermasalah'), 'error');
      });
    }, 700);
  }

  function startStorageObserver() {
    window.addEventListener('storage', (event) => {
      if (event.key === APP_KEY && !applyingRemote) queuePush();
    });

    window.addEventListener('online', () => {
      setStatus('Online • memeriksa cloud…', 'info');
      pullRemote({ reload: true })
        .then((changed) => { if (!changed) return pushLocal(); })
        .catch((error) => setStatus('Gagal sinkron: ' + error.message, 'error'));
    });

    window.addEventListener('offline', () => {
      setStatus('Offline • data tetap tersimpan di perangkat', 'warn');
    });

    pollingTimer = setInterval(() => {
      if (!navigator.onLine || !session) return;
      pullRemote({ reload: true }).catch((error) => console.warn('[OM Cloud] pull failed', error));
    }, 15000);
  }

  function loadApplication() {
    const frame = $('#appFrame');
    if (!frame) return;
    if (!frame.src || frame.src === 'about:blank') frame.src = './index.html';
    frame.onload = () => { iframeLoaded = true; };
    show('appPanel');
  }

  async function afterLogin(currentSession) {
    session = currentSession;
    $('#cloudUser').textContent = session.user.email || 'Pengguna';
    show('loadingPanel');
    setStatus('Mengambil data cloud…', 'info');

    const remote = await ensureCloudRow();
    if (remote?.state) {
      applyingRemote = true;
      localStorage.setItem(APP_KEY, JSON.stringify(remote.state));
      applyingRemote = false;
      lastRemoteUpdatedAt = remote.updated_at || new Date().toISOString();
      localStorage.setItem(LAST_SYNC_KEY, lastRemoteUpdatedAt);
    } else {
      await pushLocal();
    }

    startStorageObserver();
    setStatus(navigator.onLine ? 'Cloud aktif' : 'Offline • memakai data lokal', navigator.onLine ? 'ok' : 'warn');
    loadApplication();
  }

  async function bootstrap() {
    config = readConfig();
    if (!config) {
      show('setupPanel');
      return;
    }

    try {
      initClient();
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      if (!data.session) {
        show('loginPanel');
        $('#loginWorkspace').textContent = config.workspace;
        return;
      }
      await afterLogin(data.session);
    } catch (error) {
      console.error('[OM Cloud] bootstrap failed', error);
      setStatus('Koneksi cloud gagal: ' + (error.message || 'unknown error'), 'error');
      show('setupPanel');
      $('#setupError').textContent = error.message || 'Koneksi Supabase gagal.';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#saveCloudConfig')?.addEventListener('click', () => {
      const next = {
        url: $('#supabaseUrl').value.trim().replace(/\/$/, ''),
        key: $('#supabaseKey').value.trim(),
        workspace: $('#workspaceId').value.trim() || DEFAULT_WORKSPACE,
      };
      if (!/^https:\/\/.+\.supabase\.co$/i.test(next.url)) {
        $('#setupError').textContent = 'Project URL Supabase tidak valid.';
        return;
      }
      if (!next.key) {
        $('#setupError').textContent = 'Publishable/anon key wajib diisi.';
        return;
      }
      saveConfig(next);
      location.reload();
    });

    $('#cloudLogin')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = $('#loginButton');
      button.disabled = true;
      $('#loginError').textContent = '';
      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: $('#loginEmail').value.trim(),
          password: $('#loginPassword').value,
        });
        if (error) throw error;
        await afterLogin(data.session);
      } catch (error) {
        $('#loginError').textContent = error.message || 'Login gagal.';
      } finally {
        button.disabled = false;
      }
    });

    $('#logoutCloud')?.addEventListener('click', async () => {
      if (pollingTimer) clearInterval(pollingTimer);
      await client?.auth.signOut();
      location.reload();
    });

    $('#changeCloud')?.addEventListener('click', () => {
      if (!confirm('Ubah koneksi cloud? Data lokal tidak akan dihapus.')) return;
      localStorage.removeItem(CONFIG_KEY);
      location.reload();
    });

    const existing = readConfig();
    if (existing) {
      $('#supabaseUrl').value = existing.url;
      $('#supabaseKey').value = existing.key;
      $('#workspaceId').value = existing.workspace;
    }

    bootstrap();
  });
})();
