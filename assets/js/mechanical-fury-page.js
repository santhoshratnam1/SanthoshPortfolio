
                                        (function initMechanicalFury() {
                                            // Ensure body allows scrolling
                                            document.body.style.overflowY = 'auto';
                                            document.documentElement.style.overflowY = 'auto';

                                            // Role Toggle Functionality
                                            const primaryRoleBtn = document.getElementById('primary-role-btn');
                                            const secondaryRoleBtn = document.getElementById('secondary-role-btn');
                                            const primaryRoleContent = document.querySelector('.role-content.primary-role');
                                            const secondaryRoleContent = document.querySelector('.role-content.secondary-role');

                                            if (primaryRoleBtn && secondaryRoleBtn && primaryRoleContent && secondaryRoleContent) {
                                                primaryRoleBtn.addEventListener('click', function () {
                                                    // Update buttons
                                                    primaryRoleBtn.classList.add('active');
                                                    primaryRoleBtn.style.background = 'rgba(220, 38, 38, 0.2)';
                                                    primaryRoleBtn.style.border = '2px solid rgba(220, 38, 38, 0.5)';
                                                    primaryRoleBtn.style.color = '#ffffff';

                                                    secondaryRoleBtn.classList.remove('active');
                                                    secondaryRoleBtn.style.background = 'rgba(220, 38, 38, 0.1)';
                                                    secondaryRoleBtn.style.border = '2px solid rgba(220, 38, 38, 0.3)';
                                                    secondaryRoleBtn.style.color = 'rgba(255, 255, 255, 0.7)';

                                                    // Update content
                                                    primaryRoleContent.style.display = 'block';
                                                    secondaryRoleContent.style.display = 'none';
                                                });

                                                secondaryRoleBtn.addEventListener('click', function () {
                                                    // Update buttons
                                                    secondaryRoleBtn.classList.add('active');
                                                    secondaryRoleBtn.style.background = 'rgba(220, 38, 38, 0.2)';
                                                    secondaryRoleBtn.style.border = '2px solid rgba(220, 38, 38, 0.5)';
                                                    secondaryRoleBtn.style.color = '#ffffff';

                                                    primaryRoleBtn.classList.remove('active');
                                                    primaryRoleBtn.style.background = 'rgba(220, 38, 38, 0.1)';
                                                    primaryRoleBtn.style.border = '2px solid rgba(220, 38, 38, 0.3)';
                                                    primaryRoleBtn.style.color = 'rgba(255, 255, 255, 0.7)';

                                                    // Update content
                                                    secondaryRoleContent.style.display = 'block';
                                                    primaryRoleContent.style.display = 'none';
                                                });
                                            }

                                            // Full Overview Toggle
                                            const overviewBtn = document.getElementById('full-overview-btn');
                                            const overviewContent = document.querySelector('.project-full-overview');

                                            if (overviewBtn && overviewContent) {
                                                overviewBtn.addEventListener('click', function () {
                                                    overviewContent.classList.toggle('active');
                                                    this.classList.toggle('active');

                                                    const icon = this.querySelector('ion-icon');
                                                    if (this.classList.contains('active')) {
                                                        this.querySelector('span').textContent = 'Hide Overview';
                                                        icon.setAttribute('name', 'arrow-down-outline');
                                                        // Ensure scrolling works when content expands
                                                        setTimeout(function() {
                                                            document.body.style.overflowY = 'auto';
                                                            document.documentElement.style.overflowY = 'auto';
                                                        }, 100);
                                                    } else {
                                                        this.querySelector('span').textContent = 'Full Overview';
                                                        icon.setAttribute('name', 'arrow-forward-outline');
                                                        this.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                    }
                                                });
                                            }


                                            // Levels Toggle Functionality
                                            const levelsToggleBtns = document.querySelectorAll('.levels-toggle-btn');

                                            levelsToggleBtns.forEach(btn => {
                                                btn.addEventListener('click', function () {
                                                    const content = this.nextElementSibling;
                                                    const icon = this.querySelector('ion-icon');

                                                    if (content.style.display === 'none' || content.style.display === '') {
                                                        content.style.display = 'block';
                                                        icon.setAttribute('name', 'chevron-up-outline');
                                                        this.style.backgroundColor = 'rgba(220, 38, 38, 0.2)';
                                                    } else {
                                                        content.style.display = 'none';
                                                        icon.setAttribute('name', 'chevron-down-outline');
                                                        this.style.backgroundColor = 'rgba(220, 38, 38, 0.1)';
                                                    }
                                                });
                                            });
                                        })();

