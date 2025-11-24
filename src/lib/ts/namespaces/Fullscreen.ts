import { browser } from '$app/environment';

export namespace Fullscreen {
	interface Platform {
		isFullscreen(): Promise<boolean>;
		enableFullscreen(): Promise<void>;
		disableFullscreen(): Promise<void>;
		toggleFullscreen(): Promise<void>;
		isFullscreenSupported(): boolean;
	}

	// helper to detect Tauri at runtime
	function isRunningInTauri(): boolean{
		return browser && typeof (window as any).__TAURI__ !== 'undefined';
	}

	// Tauri implementation 
	// Windows previously
	class TauriPlatform implements Platform {
		isFullscreenSupported(): boolean {
			return true;
		}

		async _getWindow(): Promise<any | null> {
			if(!isRunningInTauri()) return null;
			try{
				const api = await import('@tauri-apps/api/webviewWindow');
			}
			catch (ex){
				 console.warn('Failed to import Tauri webviewWindow: ', ex);
				 return null;
			}
		}

		async isFullscreen(): Promise<boolean> {
			const window = await this._getWindow();
			if (!window) return false;
			
			try{
				
				const res = await (window.isFullscreen?.() as unknown);
				if (typeof res === 'boolean') return res;
			} catch{

			}
			try{
				return Boolean((window as any).metadata?.isFullscreen ?? false);
			} catch{
				return false;
			}
		}

		async enableFullscreen(): Promise<void> {
			const window = await this._getWindow();
			if (!window) return;
			try {
				await window.setFullscreen(true);

			} catch (ex){
				console.warn('Failed to enable fullscreen (Tauri): ', ex);
			}
		}

		async disableFullscreen(): Promise<void> {
			const window = await this._getWindow();
			if (!window) return;
			try {
				await window.setFullscreen(false)
			} catch (ex) {
				console.warn('Failed to disable fullscreen (Tauri): ', ex)
			}
		}

		async toggleFullscreen(): Promise<void> {
			const cur = await this.isFullscreen();
			if (cur) await this.disableFullscreen();
			else await this.enableFullscreen();
		}
	}

	// Web implementation
	class WebPlatform implements Platform {
		isFullscreenSupported(): boolean {
			if (!browser) return false;
			return 'fullscreenElement' in document;
		}
		async isFullscreen(): Promise<boolean> {
			if (!browser) return false;
			try{
				return document.fullscreenElement !== null;
			} catch{
				return false;
			}
		}

		async enableFullscreen(): Promise<void> {

			if(!browser) return;
			try{
				const element = document.documentElement;
				if (element.requestFullscreen) await element.requestFullscreen();
				else if ((element as any).webkitRequestFullScreen) (element as any).webkitRequestFullScreen();
			} catch (ex){
				console.warn('Failed to enable fullscreen (web): ', ex)
			}
		}

		async disableFullscreen(): Promise<void> {
			if(!browser) return;
			try{
				if (document.exitFullscreen) await document.exitFullscreen();
				else if ((document as any).webkitExitFullScreen) (document as any).webkitExitFullScreen();
			}catch(ex){
				console.warn('Failed to disable fullscreen (web): ', ex);
			}
		}

		async toggleFullscreen(): Promise<void> {
			const isFullscreen = await this.isFullscreen();

			if (isFullscreen) {
				await this.disableFullscreen();
			} else {
				await this.enableFullscreen();
			}
		}
	}

	// determine the platform and use the corresponding implementation
	function getPlatform(): Platform {
		//prefer Tauri implementation only when explicitly running in Tauri
		if (isRunningInTauri()) {
			return new TauriPlatform();
		} else {
			return new WebPlatform();
		}
	}

	// expose the namespace functions using the platform implementation
	export const platform: Platform = getPlatform();

	export function isFullscreenSupported(): boolean {
		return platform.isFullscreenSupported();
	}

	export async function isFullscreen(): Promise<boolean> {
		return await platform.isFullscreen();
	}

	export async function enableFullscreen(): Promise<void> {
		return await platform.enableFullscreen();
	}

	export async function disableFullscreen(): Promise<void> {
		return await platform.disableFullscreen();
	}

	export async function toggleFullscreen(): Promise<void> {
		await platform.toggleFullscreen();
	}
}
