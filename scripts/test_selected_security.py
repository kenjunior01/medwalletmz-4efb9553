"""Live security regression checks with a disposable signed-in test user.

Run after `lovable auth-session --json --create-test-user` and provisioning
the three temporary fixture IDs below. Never run as a real app account.
The calling agent removes fixtures and all test-created data afterwards.
"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

FIXTURE = 'd8000000-0000-4000-8000-00000000000'
SCREENSHOTS = Path('/tmp/browser/selected-security')


async def main():
    SCREENSHOTS.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        captured = {}

        def capture(request):
            if '/rest/v1/' in request.url:
                captured['base'] = request.url.split('/rest/v1/')[0]
                captured['headers'] = request.headers

        page.on('request', capture)
        await page.goto('http://localhost:8080/subscriptions')
        await page.get_by_text('Sem subscrições', exact=True).wait_for()
        assert captured, 'No authenticated data request was observed'
        headers = captured['headers']
        assert headers.get('authorization', '').startswith('Bearer ')
        uid = await page.evaluate("""() => {
            const k = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'));
            return k ? JSON.parse(localStorage.getItem(k)).user.id : null;
        }""")
        assert uid, 'Test session not restored'

        async def request(path, body=None, method='POST', anonymous=False):
            result = await page.evaluate("""async ({url, headers, body, method}) => {
                const r = await fetch(url, {method, headers, body: body === null ? undefined : JSON.stringify(body)});
                return {status:r.status, data:await r.json().catch(() => null)};
            }""", {
                'url': captured['base'] + '/rest/v1/' + path,
                'headers': {
                    'apikey': headers['apikey'],
                    'Authorization': 'Bearer ' + headers['apikey'] if anonymous else headers['authorization'],
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation',
                }, 'body': body, 'method': method,
            })
            return result

        def rejected(result, name):
            assert result['status'] in (400, 401, 403), f"{name}: expected denial, received {result['status']}"
            print('PASS:', name)

        rejected(await request('user_challenges', {'user_id': uid, 'challenge_id': FIXTURE+'2', 'current_value':999}), 'fabricated challenge insertion')
        joined = await request('user_challenges', {'user_id':uid, 'challenge_id':FIXTURE+'2'})
        assert joined['status']==201 and joined['data'][0]['current_value']==0
        progress_id = joined['data'][0]['id']
        rejected(await request('user_challenges?id=eq.'+progress_id, {'current_value':999}, 'PATCH'), 'fabricated challenge update')
        reward = await request('rpc/claim_challenge_reward', {'p_challenge_id':FIXTURE+'2'})
        assert reward['data']=={'success':False, 'error':'target_not_reached'}
        print('PASS: unverified challenge reward')

        rejected(await request('blood_donation_matches', {'request_id':FIXTURE+'3','donor_user_id':uid,'status':'completed'}), 'self-confirmed donation insertion')
        offered = await request('blood_donation_matches', {'request_id':FIXTURE+'3','donor_user_id':uid})
        assert offered['status']==201 and offered['data'][0]['status']=='offered'
        rejected(await request('blood_donation_matches?id=eq.'+offered['data'][0]['id'], {'status':'completed'}, 'PATCH'), 'self-confirmed donation update')

        rejected(await request('subscriptions', {'user_id':uid,'plan_id':FIXTURE+'1','status':'active','amount_paid':0}), 'unpaid active subscription')
        pending = await request('subscriptions', {'user_id':uid,'plan_id':FIXTURE+'1','status':'pending','payment_method':'mpesa'})
        assert pending['status']==201
        rejected(await request('subscriptions?id=eq.'+pending['data'][0]['id'], {'status':'active'}, 'PATCH'), 'pending subscription self-activation')
        proof = await request('subscriptions?id=eq.'+pending['data'][0]['id'], {'payment_reference':'SECURITY-TEST'}, 'PATCH')
        assert proof['status']==200 and proof['data'][0]['status']=='pending'
        print('PASS: legitimate payment proof remains pending')
        invalid_trial = await request('rpc/start_free_trial', {'p_plan_slug':'doctor-pro'})
        assert invalid_trial['data']['errorCode']=='PLAN_NOT_ELIGIBLE'
        trial = await request('rpc/start_free_trial', {'p_plan_slug':'plus-individual'})
        assert trial['status']==200 and trial['data']['success'] is True
        repeated = await request('rpc/start_free_trial', {'p_plan_slug':'plus-individual'})
        assert repeated['data']['errorCode']=='ALREADY_USED_TRIAL'
        print('PASS: eligible trial granted exactly once')
        await page.reload()
        await page.get_by_text('Ativa', exact=True).wait_for()
        await page.screenshot(path=str(SCREENSHOTS/'subscription.png'))

        rejected(await request('rpc/award_pulse_points', {'p_article_id':'malaria-sintomas-tratamento','p_correct':999,'p_points_per_correct':999}), 'caller-supplied quiz score')
        rejected(await request('rpc/submit_education_quiz', {'p_article_id':'malaria-sintomas-tratamento','p_answers':[999]}), 'invalid quiz answers')
        wrong = await request('rpc/submit_education_quiz', {'p_article_id':'malaria-sintomas-tratamento','p_answers':[2,2,2]})
        assert wrong['data']['points_awarded']==0
        await page.goto('http://localhost:8080/health/education')
        await page.get_by_text('Malária: sintomas, teste RDT e tratamento', exact=True).first.click()
        for answer in ['Assim que aparecer febre ou calafrios', '3 dias — e deves completar TODOS os comprimidos', 'Dormir debaixo de rede mosquiteira tratada (ITN)']:
            await page.get_by_role('button', name=answer, exact=True).click()
            next_button = page.get_by_role('button', name='Próxima pergunta', exact=True)
            if await next_button.count():
                await next_button.click()
            else:
                async with page.expect_response(lambda r: '/rpc/submit_education_quiz' in r.url) as response:
                    await page.get_by_role('button', name='Ver resultado', exact=True).click()
                scored = await (await response.value).json()
                assert scored['success'] is True and scored['points_awarded']==30
        await page.get_by_text('3/3 certas · +30 Pulse points', exact=True).wait_for()
        await page.screenshot(path=str(SCREENSHOTS/'quiz.png'))
        repeated = await request('rpc/submit_education_quiz', {'p_article_id':'malaria-sintomas-tratamento','p_answers':[0,1,0]})
        assert repeated['data']['points_awarded']==0
        print('PASS: server-scored quiz awards 30 points once; results visible')

        rejected(await request('rpc/increment_content_clicks', {'content_id':FIXTURE+'2'}, anonymous=True), 'anonymous campaign metric change')
        rejected(await request('rpc/increment_content_clicks', {'content_id':FIXTURE+'2'}), 'ordinary user campaign metric change')
        print('All selected live security regression checks passed.')
        await browser.close()


if __name__ == '__main__':
    asyncio.run(main())