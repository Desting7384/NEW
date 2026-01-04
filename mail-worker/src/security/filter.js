import userService from "../service/user-service";
import {userConst} from "../const/entity-const";
import BizError from "../error/biz-error";
import {t} from "../i18n/i18n";
async function filter(c, params, imageDataList, userId, name) {

	let {
		receiveEmail,
		text,
		subject,
		attachments
	} = params;

	params.name = name;

	if ((attachments.length) > 0 || (imageDataList.length > 0)) {
		const lang = c.req.header('accept-language')?.split('-')[0]
		if (lang === 'zh') {
			throw new BizError('演示站点，禁止发送图片附件');
		} else {
			throw new BizError('Demo site, image and file uploads are disabled.');
		}
	}


	if (receiveEmail.some(email => email.endsWith('gov.cn'))) {
		await c.env.kv.put('ban-' + userId, JSON.stringify(params))
		await userService.setStatus(c, { status: userConst.status.BAN, userId })
		throw new BizError(t('isBanUser'), 401)
	}

	const checkText = name + text + subject

	const response = await fetch('https://content.skymail.ink', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			pwd: c.env.jwt_secret,
			content: checkText
		})
	})

	const json = await response.json();

	if(json.Data.RiskLevel === 'high') {
		await c.env.kv.put('ban-' + userId, JSON.stringify(params))
		await userService.setStatus(c, { status: userConst.status.BAN, userId })
		throw new BizError(t('isBanUser'), 401)
	}

}

export default filter;
