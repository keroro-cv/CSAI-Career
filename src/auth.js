import jwt from 'jsonwebtoken';

export function createAccessToken(user, secret) {
    return jwt.sign({}, secret, {
        algorithm: 'HS256',
        subject: String(user.id),
        issuer: 'career',
        audience: 'career-web',
        expiresIn: '30m'
    });
}

export function authMiddleware(db, secret) {
    return (req, res, next) => {
        const header = req.get('Authorization') || '';

        if (!header.startsWith('Bearer ')) {
            return res.status(401).json({
                message: '로그인이 필요합니다.'
            });
        }
        let payload;
        try {
            payload = jwt.verify(header.slice(7), secret, {
                algorithms: ['HS256'],
                issuer: 'career',
                audience: 'career-web'
            });

            if (
                typeof payload !== 'object' ||
                !/^[1-9]\d*$/.test(payload.sub || '') ||
                !Number.isSafeInteger(Number(payload.sub)) ||
                typeof payload.exp !== 'number'
            ) {
                throw new Error('JWT 사용자 정보 오류');
            }
        } catch (error) {
            let message = '유효하지 않은 로그인 정보입니다.';
            if (error.name === 'TokenExpiredError') message = '로그인이 만료되었습니다.';
            return res.status(401).json({ message });
        }
        const user = db.prepare('SELECT id, username FROM users WHERE id = ?').get(Number(payload.sub));
        if (!user) return res.status(401).json({ message: '사용자를 찾을 수 없습니다.' });
        req.user = user;
        next();
    };
}
