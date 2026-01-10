
async function register() {
    const body = {
        username: document.getElementById('username').value,
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
    };
    await http.post('/user/register', body);
    alert('注册成功，请登录');
}

async function login() {
    try {
        const body = {
            username: document.getElementById('username').value,
            password: document.getElementById('password').value
        };
        if (username && password) {
            /*const res = await fetch('http://localhost:3000/api/v1/user/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(body)
            });
            const json = await res.json();
            console.log("==============" + json.token);
            alert('登录成功');*/
            const res = await http.post('/user/login', body);
            console.log(res.token);
            localStorage.setItem('token', res.token);
            alert('登录成功');
            showSection('upload');
        }
        else {
            alert('请填写用户名和密码');
        }
    } catch (error) {
        console.log(error);
    }
}