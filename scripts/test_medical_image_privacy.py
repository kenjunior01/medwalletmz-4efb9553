"""Live regression test using a disposable authenticated test user.

Run only after `lovable auth-session --json --create-test-user`.
Uploads one generated test image and deletes it before exiting.
"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        captured = {}

        def capture(request):
            if '/rest/v1/' in request.url:
                captured.update(base=request.url.split('/rest/v1/')[0], headers=request.headers)

        page.on('request', capture)
        await page.goto('http://localhost:8080/subscriptions')
        await page.get_by_text('Sem subscrições', exact=True).wait_for()
        assert captured
        result = await page.evaluate("""async ({base, headers}) => {
            const key = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'));
            const uid = JSON.parse(localStorage.getItem(key)).user.id;
            const path = uid + '/security-privacy-test.png';
            const normal = {apikey:headers.apikey, Authorization:headers.authorization};
            const anon = {apikey:headers.apikey, Authorization:'Bearer '+headers.apikey};
            const jsonHeaders = {...normal, 'Content-Type':'application/json'};
            const pixel = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='), c=>c.charCodeAt(0));
            const api = base + '/storage/v1';
            let uploaded = false;
            try {
                const upload = await fetch(api+'/object/med-images/'+path,{method:'POST',headers:{...normal,'Content-Type':'image/png'},body:pixel});
                if (upload.status!==200) throw new Error('Test image upload failed: '+upload.status);
                uploaded=true;
                const list=await fetch(api+'/object/list/med-images',{method:'POST',headers:jsonHeaders,body:JSON.stringify({prefix:uid,limit:10})});
                const files=await list.json();
                if (!files.some(f=>f.name==='security-privacy-test.png')) throw new Error('Owner cannot list their image');
                const anonList=await fetch(api+'/object/list/med-images',{method:'POST',headers:{...anon,'Content-Type':'application/json'},body:JSON.stringify({prefix:uid,limit:10})});
                const publicFiles=await anonList.json();
                if (Array.isArray(publicFiles) && publicFiles.length!==0) throw new Error('Anonymous listing leaked image');
                const publicFile=await fetch(api+'/object/public/med-images/'+path,{headers:anon});
                if (publicFile.ok) throw new Error('Public image URL remains accessible');
                const signed=await fetch(api+'/object/sign/med-images/'+path,{method:'POST',headers:jsonHeaders,body:JSON.stringify({expiresIn:60})});
                const signedData=await signed.json();
                if (!signed.ok || !signedData.signedURL) throw new Error('Owner cannot create temporary link');
                const signedFile=await fetch(api+signedData.signedURL);
                if (!signedFile.ok) throw new Error('Owner temporary link fails');
                const crossUpload=await fetch(api+'/object/med-images/00000000-0000-4000-8000-000000000009/security-test.png',{method:'POST',headers:{...normal,'Content-Type':'image/png'},body:pixel});
                if (crossUpload.ok) throw new Error('Upload to another owner folder allowed');
                const licenses=await fetch(base+'/rest/v1/doctor_profiles?select=license_url,license_number&limit=1',{headers:normal});
                if (licenses.ok) throw new Error('Private doctor credentials readable');
                const catalog=await fetch(base+'/rest/v1/medical_specialties?select=id,name&limit=1',{headers:anon});
                if (!catalog.ok) throw new Error('Public specialty catalog was restricted');
                return {owner_list:true,anonymous_list_blocked:true,public_url_blocked:true,signed_link:true,cross_owner_upload_blocked:true,licenses_private:true,public_catalog:true};
            } finally {
                if(uploaded) {
                    const deletion=await fetch(api+'/object/med-images',{method:'DELETE',headers:jsonHeaders,body:JSON.stringify({prefixes:[path]})});
                    if(!deletion.ok) throw new Error('Test image cleanup failed');
                }
            }
        }""", captured)
        assert all(result.values())
        print('PASS: owner-only image access, private URLs, temporary links, private licenses and public specialties')
        screenshots = Path('/tmp/browser/medical-image-privacy')
        screenshots.mkdir(parents=True, exist_ok=True)
        await page.goto('http://localhost:8080/health/doctors')
        await page.wait_for_timeout(1500)
        await page.screenshot(path=str(screenshots/'catalog.png'))
        await browser.close()


if __name__ == '__main__':
    asyncio.run(main())